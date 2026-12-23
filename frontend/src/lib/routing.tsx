import { useMemo } from "react";
import { Link as RouterLink, useNavigate, useLocation } from "react-router-dom";
import type { ComponentProps } from "react";

type LinkProps = Omit<ComponentProps<typeof RouterLink>, "to"> & { href: string };
export default function Link({ href, ...props }: LinkProps) {
  return <RouterLink to={href} {...props} />;
}
export function useRouter() {
  const navigate = useNavigate();
  return useMemo(() => ({
    push: (path: string) => navigate(path),
    replace: (path: string) => navigate(path, { replace: true }),
    refresh: () => { /* React routes already update from the new session. */ },
  }), [navigate]);
}
export function usePathname() { return useLocation().pathname; }
export { useParams } from "react-router-dom";
