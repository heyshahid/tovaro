"use client";
import type { FormEventHandler, ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CircleAlert } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { Brand, canvas, button, dark, surface } from "./PublicFrame";
import { Providers } from "./Site";
import { entrance, SwitchView } from "./workspace/Motion";

export function AuthPanel({
  mode,
  error,
  loading,
  onSubmit,
  children,
}: {
  mode: "signin" | "signup";
  error: string;
  loading: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  children: ReactNode;
}) {
  const login = mode === "signin";
  return (
    <MotionConfig reducedMotion="user">
      <main
        className={
          canvas +
          " grid min-h-[100svh] place-items-center bg-[#F7F7F5] px-4 py-10"
        }
      >
        <motion.section
          {...entrance(0)}
          className={surface + " w-full max-w-[446px] overflow-hidden"}
        >
          <div className="px-6 py-8 sm:p-11">
            <div className="mb-9 flex justify-center">
              <Brand />
            </div>
            <h1 className="text-center text-[28px] font-bold leading-tight tracking-[-0.05em]">
              {login ? "Welcome back" : "Create your account"}
            </h1>
            <p className="mt-2 text-center text-[14px] text-zinc-500">
              {login
                ? "Sign in to your Tovaro workspace."
                : "Start free. No credit card needed."}
            </p>
            <AnimatePresence initial={false}>
              {error && (
                <motion.div
                  key={error}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <p
                    role="alert"
                    className="mt-5 flex items-start gap-2 rounded-xl border border-black/[0.06] bg-[#F7F7F5] p-4 text-[13px] font-medium text-zinc-800 [overflow-wrap:anywhere]"
                  >
                    <CircleAlert className="mt-0.5 shrink-0" size={16} />
                    {error}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
            <form
              onSubmit={onSubmit}
              aria-busy={loading}
              className="mt-7 space-y-5 [&_label]:mb-2 [&_label]:block [&_label]:text-[13px] [&_label]:font-semibold [&_input]:w-full [&_input]:rounded-xl [&_input]:border [&_input]:border-black/[0.1] [&_input]:bg-white [&_input]:px-4 [&_input]:py-3.5 [&_input]:text-[16px] sm:[&_input]:text-[14px] [&_input]:shadow-xs [&_input]:outline-none [&_input]:transition-shadow [&_input:focus]:border-zinc-400 [&_input:focus]:ring-[3px] [&_input:focus]:ring-black/[0.05]"
            >
              {children}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-zinc-500">
                {!login && <span>At least 10 characters</span>}
                <Link
                  className="ml-auto font-medium hover:text-black hover:underline"
                  href="/forgot-password"
                >
                  Forgot password?
                </Link>
              </div>
              <button
                type="submit"
                disabled={loading}
                className={button + " " + dark + " w-full disabled:opacity-60"}
              >
                <SwitchView name={loading ? "busy" : "ready"}>
                  <span
                    aria-live="polite"
                    className="flex items-center justify-center gap-2"
                  >
                    {loading
                      ? login
                        ? "Signing in…"
                        : "Creating account…"
                      : login
                        ? "Sign in"
                        : "Start free"}
                    {!loading && <ArrowRight size={16} />}
                  </span>
                </SwitchView>
              </button>
            </form>
            <div className="mt-6 border-t border-black/[0.06] pt-5">
              <Providers />
            </div>
          </div>
          <p className="border-t border-black/[0.06] bg-[#FAFAFA] px-4 py-5 text-center text-[13px] text-zinc-600">
            {login ? "New to Tovaro?" : "Already have an account?"}{" "}
            <Link
              href={login ? "/signup" : "/signin"}
              className="font-semibold text-[#111110] hover:underline"
            >
              {login ? "Sign up free" : "Sign in"}
            </Link>
          </p>
        </motion.section>
      </main>
    </MotionConfig>
  );
}
