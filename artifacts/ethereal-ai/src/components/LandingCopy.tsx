import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

function translateNode(node: ReactNode, translate: (value: string) => string): ReactNode {
  if (typeof node === "string") {
    const leading = node.match(/^\s*/)?.[0] ?? "";
    const trailing = node.match(/\s*$/)?.[0] ?? "";
    const value = node.trim();
    return value ? `${leading}${translate(value)}${trailing}` : node;
  }
  if (Array.isArray(node)) return Children.map(node, (child) => translateNode(child, translate));
  if (!isValidElement(node)) return node;

  const element = node as ReactElement<{ children?: ReactNode; "aria-label"?: string; title?: string }>;
  const props = element.props;
  const translatedProps: Record<string, unknown> = {};
  if (props["aria-label"]) translatedProps["aria-label"] = translate(props["aria-label"]);
  if (props.title) translatedProps.title = translate(props.title);
  if ("children" in props) translatedProps.children = translateNode(props.children, translate);
  return cloneElement(element, translatedProps);
}

/**
 * Localises the current Hall 1 surface by its exact, reviewed English source copy.
 * This deliberately uses the isolated landing2026 namespace so legacy campaign
 * strings can never leak into the current investor page.
 */
export function LandingCopy({ children }: { children: ReactNode }) {
  const { t } = useTranslation("landing2026");
  const copy = t("copy", { returnObjects: true }) as Record<string, string>;
  return <>{translateNode(children, (value) => copy[value] || value)}</>;
}