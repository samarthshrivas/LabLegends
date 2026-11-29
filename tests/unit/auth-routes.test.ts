import { describe, expect, it } from "vitest";
import {
  buildLoginRedirect,
  isProtectedPath,
  isPublicPath,
  resolveRouteRedirect,
  workspacePathForRole,
  type RouteRedirectInput,
} from "@/lib/auth/routes";

describe("isProtectedPath", () => {
  it.each([
    "/student",
    "/teacher",
    "/lab",
    "/results",
    "/missions",
    "/progress",
    "/tutorial",
  ])("treats %s as protected", (path) => {
    expect(isProtectedPath(path)).toBe(true);
  });

  it.each([
    "/student/missions/ohms-law",
    "/teacher/reports",
    "/lab/ohms-law",
    "/results/attempt-1",
    "/missions/ohms-law",
    "/progress/weekly",
    "/tutorial/intro",
  ])("treats nested %s as protected", (path) => {
    expect(isProtectedPath(path)).toBe(true);
  });

  it.each(["/student/", "/lab/", "/missions/"])(
    "treats trailing-slash %s as protected",
    (path) => {
      expect(isProtectedPath(path)).toBe(true);
    },
  );

  it("ignores query strings and hashes when matching", () => {
    expect(isProtectedPath("/student?tab=1")).toBe(true);
    expect(isProtectedPath("/lab/ohms-law#setup")).toBe(true);
  });

  it("decodes percent-encoding and collapses duplicate slashes", () => {
    expect(isProtectedPath("/%73tudent")).toBe(true);
    expect(isProtectedPath("///student")).toBe(true);
    expect(isProtectedPath("\\\\student")).toBe(true);
  });

  it("normalizes an all-slash path to the public root", () => {
    expect(isPublicPath("///")).toBe(true);
  });

  it.each(["/", "/login", "/offline", "/students", "/mission", "/labrador", "/unknown"])(
    "does not treat %s as protected",
    (path) => {
      expect(isProtectedPath(path)).toBe(false);
    },
  );
});

describe("isPublicPath", () => {
  it.each(["/", "/offline", "/manifest.webmanifest", "/sw.js"])(
    "treats %s as public",
    (path) => {
      expect(isPublicPath(path)).toBe(true);
    },
  );

  it("normalizes trailing slashes for public paths", () => {
    expect(isPublicPath("/offline/")).toBe(true);
    expect(isPublicPath("/manifest.webmanifest/")).toBe(true);
    expect(isPublicPath("/sw.js/")).toBe(true);
  });

  it.each(["/login", "/student", "/lab", "/offline/extra", "/unknown"])(
    "does not treat %s as public",
    (path) => {
      expect(isPublicPath(path)).toBe(false);
    },
  );
});

describe("buildLoginRedirect", () => {
  it("encodes the next path", () => {
    expect(buildLoginRedirect("/student")).toBe("/login?next=%2Fstudent");
  });

  it("preserves a query string in the next parameter", () => {
    expect(buildLoginRedirect("/lab/ohms-law?tab=setup")).toBe(
      "/login?next=%2Flab%2Fohms-law%3Ftab%3Dsetup",
    );
  });

  it.each([
    "https://example.com",
    "//example.com",
    "/\\evil.example",
    "javascript:alert(1)",
    "",
  ])("falls back to / for unsafe next path %s", (path) => {
    expect(buildLoginRedirect(path)).toBe("/login?next=%2F");
  });
});

describe("workspacePathForRole", () => {
  it("maps student to /student", () => {
    expect(workspacePathForRole("student")).toBe("/student");
  });

  it("maps teacher to /teacher", () => {
    expect(workspacePathForRole("teacher")).toBe("/teacher");
  });
});

describe("resolveRouteRedirect", () => {
  const anonymous: Omit<RouteRedirectInput, "path"> = {
    isAuthenticated: false,
    role: null,
  };
  const student: Omit<RouteRedirectInput, "path"> = {
    isAuthenticated: true,
    role: "student",
  };
  const teacher: Omit<RouteRedirectInput, "path"> = {
    isAuthenticated: true,
    role: "teacher",
  };

  it("redirects an anonymous protected request to login with next", () => {
    expect(resolveRouteRedirect({ path: "/student/missions", ...anonymous })).toBe(
      "/login?next=%2Fstudent%2Fmissions",
    );
  });

  it("handles a trailing-slash protected path", () => {
    expect(resolveRouteRedirect({ path: "/teacher/", ...anonymous })).toBe(
      "/login?next=%2Fteacher%2F",
    );
  });

  it("keeps the query string in next", () => {
    expect(resolveRouteRedirect({ path: "/lab/ohms-law?run=2", ...anonymous })).toBe(
      "/login?next=%2Flab%2Fohms-law%3Frun%3D2",
    );
  });

  it.each(["/", "/offline", "/manifest.webmanifest", "/sw.js"])(
    "never redirects public path %s when anonymous",
    (path) => {
      expect(resolveRouteRedirect({ path, ...anonymous })).toBeNull();
    },
  );

  it("never redirects public paths when authenticated", () => {
    expect(resolveRouteRedirect({ path: "/offline", ...student })).toBeNull();
  });

  it("leaves anonymous visitors on /login", () => {
    expect(resolveRouteRedirect({ path: "/login", ...anonymous })).toBeNull();
  });

  it("sends an authenticated student from /login to /student", () => {
    expect(resolveRouteRedirect({ path: "/login", ...student })).toBe("/student");
  });

  it("sends an authenticated teacher from /login to /teacher", () => {
    expect(resolveRouteRedirect({ path: "/login", ...teacher })).toBe("/teacher");
  });

  it("handles /login with a trailing slash", () => {
    expect(resolveRouteRedirect({ path: "/login/", ...teacher })).toBe("/teacher");
  });

  it("defaults to the student workspace when the role is missing", () => {
    expect(
      resolveRouteRedirect({ path: "/login", isAuthenticated: true, role: null }),
    ).toBe("/student");
  });

  it("allows authenticated users on protected paths", () => {
    expect(resolveRouteRedirect({ path: "/results/attempt-1", ...student })).toBeNull();
  });

  it("sends a student away from teacher routes", () => {
    expect(resolveRouteRedirect({ path: "/teacher", ...student })).toBe("/student");
    expect(resolveRouteRedirect({ path: "/teacher/reports", ...student })).toBe("/student");
  });

  it("allows a teacher on teacher routes", () => {
    expect(resolveRouteRedirect({ path: "/teacher/reports", ...teacher })).toBeNull();
  });

  it.each(["/unknown", "/students", "/login-help"])(
    "does not redirect unknown path %s",
    (path) => {
      expect(resolveRouteRedirect({ path, ...anonymous })).toBeNull();
    },
  );
});
