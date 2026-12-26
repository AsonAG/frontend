import { Box, Button, Link, Stack } from "@mui/material";
import { OpenInNew } from "@mui/icons-material";
import { Link as RouterLink, useParams } from "react-router";
import { useContext } from "react";
import { FieldContext } from "../Field";
import { FieldValueTextComponent } from "./FieldValueTextComponent";
import React from "react";

export function FieldValueLinkComponent() {
	const { field, displayName, isReadonly } = useContext(FieldContext);

	const isEmployeeLink = !!field.attributes?.["employeeLink"];
	if (isEmployeeLink) {
		return <EmployeeLink text={displayName} />;
	}

	if (isReadonly && field.value) {
		return (
			<Box flex={1}>
				<Button
					variant="outlined"
					href={field.value}
					target="_blank"
					rel="noopener"
					endIcon={<OpenInNew />}
				>
					{field.displayName}
				</Button>
			</Box>
		);
	}

	return (
		<Stack flex={1}>
			<FieldValueTextComponent />
			{field.value && (
				<Box m={0.75}>
					<Link href={field.value} target="_blank" rel="noopener">
						{field.value}
					</Link>
				</Box>
			)}
		</Stack>
	);
}

function EmployeeLink({ text }: { text: string }) {
	const { orgId, payrollId, employeeId } = useParams();
	const to = `/orgs/${orgId}/payrolls/${payrollId}/hr/employees/${employeeId}`;
	return (
		<Link component={RouterLink} to={to}>
			{text}
		</Link>
	);
}
