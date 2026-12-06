import { Navigate, useLocation } from "react-router-dom";

/**
 * The présentation now lives on the home page. Old addresses
 * (/presentation, /presentation#missions…) land on the same section there.
 */
export default function PresentationPage() {
  const { hash } = useLocation();
  return <Navigate to={{ pathname: "/", hash: hash || "#presentation" }} replace />;
}
