import { o as __toESM } from "../_runtime.mjs";
import { C as require_react, S as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { S as useNavigate, x as Navigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { f as readSignedOut, i as clearSignedOut } from "./signed-out-DJMaxBJ7.mjs";
import { r as signIn, t as authClient } from "./client-B_iDXhKC.mjs";
import { o as GROK_PROVIDERS } from "./verify.server-Bi76Acvu.mjs";
import { b as Button, i as Route$5, s as useCurrentUserState } from "./router-CGGLnscc.mjs";
import { t as Input } from "./input-D_0yBhvH.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/login-Cb2gr-RQ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function LoginPage() {
	const { user, isPending } = useCurrentUserState();
	const { mode } = Route$5.useSearch();
	const navigate = useNavigate();
	const creating = mode === "up";
	const [name, setName] = (0, import_react.useState)("");
	const [email, setEmail] = (0, import_react.useState)("");
	const [password, setPassword] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	if (!isPending && user && !readSignedOut()) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, { to: "/" });
	async function onEmail(event) {
		event.preventDefault();
		setError("");
		if (password.length < 8) {
			setError("Use at least 8 characters.");
			return;
		}
		setBusy(true);
		try {
			if (creating) {
				const result = await authClient.signUp.email({
					email: email.trim(),
					password,
					name: name.trim() || email.trim().split("@")[0] || "Seller",
					callbackURL: "/"
				});
				if (result.error) throw new Error(result.error.message ?? "Could not create the account.");
				if (!result.data?.user) throw new Error("Could not create the account.");
			} else {
				const result = await authClient.signIn.email({
					email: email.trim(),
					password,
					callbackURL: "/"
				});
				if (result.error) throw new Error(result.error.message ?? "Could not sign in.");
				if (!result.data?.user) throw new Error("Could not sign in.");
			}
			clearSignedOut();
			if (!(await authClient.getSession()).data?.user) throw new Error(creating ? "Could not create the account." : "Could not sign in.");
			await navigate({ to: "/" });
		} catch (caught) {
			setError(caught instanceof Error ? caught.message : "Could not sign in.");
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "grid min-h-dvh place-items-center bg-bg px-4 py-10 text-fg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold text-primary",
					children: "ShowMyCard"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "mt-1 text-2xl font-semibold tracking-tight",
					children: creating ? "Create your account" : "Sign in"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "Save your cards and sales to your account"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-6 flex flex-col gap-2",
					children: GROK_PROVIDERS.map((provider) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "secondary",
						className: "h-12 w-full",
						onClick: () => {
							setError("");
							signIn(provider.providerId, { callbackURL: "/" }).catch((caught) => {
								setError(caught instanceof Error ? caught.message : "Could not sign in.");
							});
						},
						children: ["Continue with ", provider.label]
					}, provider.providerId))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "my-4 text-center text-xs text-subtle",
					children: "or"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "flex flex-col gap-3",
					onSubmit: (event) => void onEmail(event),
					children: [
						creating ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-sm font-medium",
							children: ["Name", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								value: name,
								onChange: (event) => setName(event.target.value),
								autoComplete: "name",
								className: "mt-1.5"
							})]
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-sm font-medium",
							children: ["Email", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "email",
								required: true,
								value: email,
								onChange: (event) => setEmail(event.target.value),
								autoComplete: "email",
								className: "mt-1.5"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-sm font-medium",
							children: ["Password", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								type: "password",
								required: true,
								value: password,
								onChange: (event) => setPassword(event.target.value),
								autoComplete: creating ? "new-password" : "current-password",
								className: "mt-1.5"
							})]
						}),
						error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-danger",
							children: error
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "submit",
							className: "h-12 w-full",
							disabled: busy,
							children: busy ? "Please wait…" : creating ? "Create account" : "Sign in with email"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "mt-4 w-full text-center text-sm font-medium text-primary",
					onClick: () => {
						setError("");
						navigate({
							to: "/login",
							search: { mode: creating ? "in" : "up" }
						});
					},
					children: creating ? "Already have an account? Sign in" : "Need an account? Sign up"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-4 text-center text-xs text-subtle",
					children: "Password reset by email isn't available. Use Google or X if you forget it."
				})
			]
		})
	});
}
//#endregion
export { LoginPage as component };
