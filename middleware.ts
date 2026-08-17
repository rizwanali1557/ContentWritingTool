import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: { signIn: "/login" },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/content/:path*",
    "/advanced-article/:path*",
    "/humanize/:path*",
    "/history/:path*",
    "/settings/:path*",
    "/analytics/:path*",
    "/templates/:path*",
    "/billing/:path*",
  ],
};
