import { useRef, useState, useEffect, useMemo } from "react";
import { buildCase, addCase } from "../api/FetchClient";
import { toast } from "../utils/dataAtoms";

function mapCase(_case, attachments) {
	return {
		caseName: _case.name,
		values: _case.fields.map((f) => ({
			caseName: _case.name,
			caseFieldName: f.name,
			value: f.value,
			start: f.start,
			end: f.end,
			documents: attachments[f.id],
			tags: f.valueTags,
			attributes: f.valueAttributes,
		})),
	};
}

function isProblemDetails(response) {
	return !!response.headers
		.get("Content-Type")
		?.includes("application/problem+json");
}

export function useCaseData(params, payroll) {
	const attachments = useRef({});
	const [caseData, setCaseData] = useState(null);
	const [caseErrors, setCaseErrors] = useState([]);
	const [loading, setLoading] = useState(true);
	const [fatalError, setFatalError] = useState(null);
	const [submitting, setSubmitting] = useState(false);
	const [reason, setReason] = useState("");
	const [includeReasonInPayslip, setIncludeReasonInPayslip] = useState(true);
	let [startDate, setStartDate] = useState(null);
	let [endDate, setEndDate] = useState(null);

	const isReadonlyCase = useMemo(
		() =>
			caseData?.fields.every(
				(field) =>
					field.valueType === "None" || field.valueType === "WebResource",
			) ?? true,
		[caseData],
	);

	useEffect(() => {
		const loadData = async () => {
			await _buildCase();
			setLoading(false);
		};
		loadData();
	}, []);

	function getCaseChangeSetup() {
		if (!caseData) {
			return null;
		}
		const reasonOnWageTypeNumber =
			caseData.attributes?.["reasonOnWageTypeNumber"] ?? null;
		const attributes =
			!!reasonOnWageTypeNumber && includeReasonInPayslip
				? {
						reasonOnWageTypeNumber,
						includeReasonInPayslip: "true",
					}
				: null;

		const caseChangeSetup = {
			reason: reason !== "" ? reason : null,
			divisionId: payroll.divisionId,
			case: mapCase(caseData, attachments),
			start: startDate?.toISOString(),
			end: endDate?.toISOString(),
			attributes,
		};
		if (params.employeeId) {
			caseChangeSetup.employeeId = params.employeeId;
		}
		return caseChangeSetup;
	}

	function showError(message, messageArgs) {
		if (caseData) {
			// keep the form, so that the user does not lose their input
			toast("error", message, messageArgs);
		} else {
			setFatalError({ message, messageArgs });
		}
	}

	function showUnexpectedError(traceId) {
		if (traceId) {
			showError("Something went wrong. (Trace ID {{traceId}})", { traceId });
		} else {
			showError("Something went wrong.");
		}
	}

	async function handleError(caseResponse) {
		if (caseResponse.status === 404) {
			showError("The event does not exist or you do not have permission.");
			return;
		}
		// server errors only have a JSON body if they are problem details
		const response =
			caseResponse.status < 500 || isProblemDetails(caseResponse)
				? await caseResponse.json().catch(() => null)
				: null;
		if (caseResponse.status >= 500) {
			showUnexpectedError(response?.traceId);
		} else if (response && typeof response === "string") {
			setCaseErrors([response]);
		} else if (response?.errors) {
			const errors = Object.entries(response.errors).flatMap((entry) =>
				entry[1].flatMap((e) => `${entry[0]}: ${e}`),
			);
			setCaseErrors(errors);
		} else {
			showUnexpectedError(response?.traceId);
		}
	}

	async function _buildCase() {
		const caseResponse = await buildCase(params, getCaseChangeSetup());
		if (caseResponse.ok) {
			setCaseData(await caseResponse.json());
			setCaseErrors([]);
		} else {
			await handleError(caseResponse);
		}
	}

	async function _addCase(onCaseAdded) {
		setSubmitting(true);
		try {
			const caseResponse = await addCase(params, getCaseChangeSetup());
			if (caseResponse.ok) {
				onCaseAdded();
			} else {
				await handleError(caseResponse);
			}
		} finally {
			setSubmitting(false);
		}
	}

	return {
		caseData,
		caseErrors,
		fatalError,
		attachments,
		loading,
		submitting,
		isReadonlyCase,
		startDate,
		endDate,
		reason,
		setReason,
		includeReasonInPayslip,
		setIncludeReasonInPayslip,
		setStartDate: (updatedStartDate) => {
			// setStartDate does not immediately update startDate..
			// so we need to update the value and trigger the rerender
			startDate = updatedStartDate;
			setStartDate(updatedStartDate);
			_buildCase();
		},
		setEndDate: (updatedEndDate) => {
			endDate = updatedEndDate;
			setEndDate(updatedEndDate);
			_buildCase();
		},
		buildCase: _buildCase,
		addCase: _addCase,
	};
}
