"use client";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import {
  validateSignInInput,
  validateSignUpInput,
} from "@/lib/auth-validation";
import {
  AuthCharacterStage,
  type ActiveField,
} from "@/src/components/AuthCharacterStage";
import { getLoginRedirectPath } from "./actions";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const isSignUp = searchParams.get("mode") === "signup";
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGitHubLoading, setIsGitHubLoading] = useState(false);
  const [activeField, setActiveField] = useState<ActiveField>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [emailLength, setEmailLength] = useState(0);
  const [passwordLength, setPasswordLength] = useState(0);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const label = isSignUp ? "Đăng ký" : "Đăng nhập";

  useEffect(() => {
    let cancelled = false;

    async function redirectByRole() {
      try {
        const path = await getLoginRedirectPath();

        if (!cancelled) {
          router.replace(path);
        }
      } catch {
        if (!cancelled) {
          router.replace("/login");
        }
      }
    }

    if (!isSessionPending && session?.user) {
      redirectByRole();
    }

    return () => {
      cancelled = true;
    };
  }, [isSessionPending, router, session]);

  const showFormError = (message: string) => {
    setError(message);
    setShakeTrigger((trigger) => trigger + 1);
  };

  async function handleGitHubSignIn() {
    setError("");
    setIsGitHubLoading(true);

    try {
      const result = await authClient.signIn.social({
        provider: "github",
        callbackURL: "/login",
      });

      if (result.error) {
        showFormError(
          result.error.message ?? "Không thể đăng nhập bằng GitHub.",
        );
        setIsGitHubLoading(false);
      }
    } catch {
      showFormError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
      setIsGitHubLoading(false);
    }
  }

  async function handleSubmit(
    e: FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault(); // không xoá form khi báo lỗi
    setError("");
    setIsSubmitting(true);
    const data = new FormData(e.currentTarget);
    const email = data.get("email");
    const password = String(data.get("password"));

    try {
      if (isSignUp) {
        const validation = validateSignUpInput({
          email,
          password,
          hodem: data.get("hodem"),
          tenlot: data.get("tenlot"),
          ten: data.get("ten"),
          username: data.get("username"),
          dienthoai: data.get("dienthoai"),
        });
        if (!validation.success) {
          showFormError("Vui lòng điền đầy đủ và chính xác tất cả thông tin.");
          return;
        }

        const {
          email: validEmail,
          password: validPassword,
          hodem,
          tenlot,
          ten,
          username,
          dienthoai,
        } = validation.data;
        const result = await authClient.signUp.email({
          email: validEmail,
          password: validPassword,
          name: [hodem, tenlot, ten].join(" "),
          hodem,
          tenlot,
          ten,
          username,
          dienthoai,
        });
        if (result.error) {
          showFormError(result.error.message ?? "Không thể tạo tài khoản.");
          return;
        }
      } else {
        const validation = validateSignInInput({ email, password });
        if (!validation.success) {
          showFormError("Vui lòng nhập email và mật khẩu hợp lệ.");
          return;
        }

        const result = await authClient.signIn.email(validation.data);
        if (result.error) {
          showFormError(result.error.message ?? "Sai tài khoản hoặc mật khẩu.");
          return;
        }
      }

      if (isSignUp) {
        // Tài khoản vừa đăng ký mặc định có role User
        router.replace("/");
      } else {
        // Kiểm tra role từ database để điều hướng
        const path = await getLoginRedirectPath();
        window.location.href = path;
      }

      router.refresh();
    } catch {
      showFormError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isSessionPending || session?.user) {
    return (
      <main className="flex min-h-[calc(100dvh-5rem)] items-center justify-center px-4">
        <p className="text-sm text-[var(--text-muted)]">
          Đang kiểm tra trạng thái đăng nhập...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-[calc(100dvh-5rem)] items-center justify-center overflow-y-auto px-4 py-6 sm:px-6 lg:py-4">
      <div className="grid w-full max-w-5xl grid-cols-1 gap-6 rounded-[32px] border border-[var(--border)] p-4 sm:p-6 lg:grid-cols-2 lg:items-end lg:gap-8">
        <AuthCharacterStage
          activeField={activeField}
          showPassword={showPassword}
          emailLength={emailLength}
          passwordLength={passwordLength}
          shakeTrigger={shakeTrigger}
        />
        <form
          onSubmit={handleSubmit}
          className="grid w-full gap-3 p-1 sm:gap-5 sm:p-6"
        >
          <div className="text-center lg:text-left">
            <h1 className="text-2xl font-bold text-[var(--text)]">{label}</h1>
            {!isSignUp && (
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                Đăng nhập để quản lý chi tiêu
              </p>
            )}
          </div>

          {isSignUp && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
                  Họ
                  <input
                    name="hodem"
                    maxLength={20}
                    autoComplete="family-name"
                    required
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
                  Tên lót
                  <input
                    name="tenlot"
                    maxLength={20}
                    required
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
                  />
                </label>
                <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
                  Tên
                  <input
                    name="ten"
                    maxLength={10}
                    autoComplete="given-name"
                    required
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
                  />
                </label>
              </div>
              <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
                Tên đăng nhập
                <input
                  name="username"
                  maxLength={50}
                  autoComplete="username"
                  required
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
                />
              </label>
            </>
          )}

          <div
            className={
              isSignUp ? "grid grid-cols-1 gap-4 sm:grid-cols-2" : "grid gap-4"
            }
          >
            <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
              Email
              <input
                name="email"
                type="email"
                maxLength={50}
                autoComplete="email"
                required
                onFocus={() => setActiveField("email")}
                onBlur={() => setActiveField(null)}
                onChange={(event) => setEmailLength(event.target.value.length)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
              />
            </label>
            {isSignUp && (
              <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
                Số điện thoại
                <input
                  name="dienthoai"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  autoComplete="tel"
                  required
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] px-4 py-3 outline-none focus:border-[var(--primary)]"
                />
              </label>
            )}
          </div>

          <label className="grid gap-1.5 text-sm font-medium text-[var(--text)]">
            Mật khẩu
            <div className="relative flex items-center">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                minLength={isSignUp ? 9 : 8}
                autoComplete={isSignUp ? "new-password" : "current-password"}
                placeholder={
                  isSignUp
                    ? "Ít nhất 9 ký tự, gồm chữ và số"
                    : "Nhập mật khẩu"
                }
                required
                onFocus={() => setActiveField("password")}
                onBlur={() => setActiveField(null)}
                onChange={(event) =>
                  setPasswordLength(event.target.value.length)
                }
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-background)] py-3 pl-4 pr-14 outline-none focus:border-[var(--primary)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                className="absolute right-3 rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:bg-black/5 hover:text-[var(--text)]"
              >
                {showPassword ? "Ẩn" : "Hiện"}
              </button>
            </div>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-red-100 p-3 text-center text-sm text-red-600"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={isSubmitting || isGitHubLoading}
            className="rounded-full [background:var(--button-primary)] py-3.5 text-sm font-semibold text-[var(--button-primary-text)] transition enabled:hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? "Đang xử lý..." : label}
          </button>
          <p className="text-center text-sm text-[var(--text-muted)]">
            {isSignUp ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
            <button
              type="button"
              disabled={isSubmitting || isGitHubLoading}
              onClick={() => {
                setError("");
                router.push(isSignUp ? "/login" : "/login?mode=signup");
              }}
              className="font-semibold text-[var(--primary)] hover:underline"
            >
              {isSignUp ? "Đăng nhập" : "Tạo tài khoản"}
            </button>
          </p>
          <button
            type="button"
            onClick={handleGitHubSignIn}
            disabled={isSubmitting || isGitHubLoading}
            aria-busy={isGitHubLoading}
            className="flex items-center justify-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] py-3.5 text-sm font-semibold text-[var(--text)] transition enabled:hover:bg-[var(--surface-soft)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGitHubLoading && (
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent"
              />
            )}
            {isGitHubLoading ? "Đang kết nối GitHub..." : "Đăng nhập với GitHub"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}