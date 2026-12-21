import { SxProps, Theme, Typography } from "@mui/material";
import { useMemo } from "react";
import { base64Decode } from "../services/converters/BinaryConverter";
import React from "react";

const codeTypographySx: SxProps<Theme> = {
	whiteSpace: "pre-wrap",
	wordBreak: "break-word",
	overflow: "auto",
};

type XmlViewProps = {
	title?: string;
	base64content: string;
};

export function XmlView({ title, base64content }: XmlViewProps) {
	const xml = useMemo(() => base64Decode(base64content), [base64content]);
	const prettyXml = useMemo(() => prettifyXml(xml), [xml]);
	return (
		<>
			{title && <Typography variant="h6">{title}</Typography>}
			<Typography variant="code" sx={codeTypographySx}>
				{prettyXml}
			</Typography>
		</>
	);
}

const INDENT = "  ";

function prettifyXml(sourceXml: string) {
	if (!sourceXml) {
		return "";
	}
	const xmlDoc = new DOMParser().parseFromString(sourceXml, "application/xml");
	if (xmlDoc.getElementsByTagName("parsererror").length > 0) {
		// malformed XML: show the document as is instead of the parser error
		return sourceXml;
	}
	if (xmlDoc.documentElement) {
		indentElement(xmlDoc.documentElement, 0);
	}
	const serializer = new XMLSerializer();
	// serializing the nodes individually omits the XML declaration
	return Array.from(xmlDoc.childNodes)
		.map((node) => serializer.serializeToString(node))
		.join("\n");
}

function indentElement(element: Element, depth: number) {
	const children = Array.from(element.childNodes);
	// whitespace is significant next to text, so leave such elements untouched
	if (
		children.every(isWhitespaceText) ||
		children.some((node) => isText(node) && !isWhitespaceText(node)) ||
		element.getAttribute("xml:space") === "preserve"
	) {
		return;
	}
	const doc = element.ownerDocument;
	const lineBreak = "\n" + INDENT.repeat(depth);
	for (const child of children) {
		if (isWhitespaceText(child)) {
			element.removeChild(child);
			continue;
		}
		element.insertBefore(doc.createTextNode(lineBreak + INDENT), child);
		if (child.nodeType === Node.ELEMENT_NODE) {
			indentElement(child as Element, depth + 1);
		}
	}
	element.appendChild(doc.createTextNode(lineBreak));
}

function isText(node: Node) {
	return (
		node.nodeType === Node.TEXT_NODE ||
		node.nodeType === Node.CDATA_SECTION_NODE
	);
}

function isWhitespaceText(node: Node) {
	return node.nodeType === Node.TEXT_NODE && !node.nodeValue?.trim();
}
