import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthForm } from "./auth-form";

const pushMock = vi.fn();
const refreshMock = vi.fn();
const signInWithPasswordMock = vi.fn();
const signInWithOAuthMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

vi.mock("@/lib/supabase/client", () => ({
  createSupabaseBrowserClient: () => ({
    auth: {
      signInWithPassword: signInWithPasswordMock,
      signInWithOAuth: signInWithOAuthMock,
    },
  }),
}));

describe("AuthForm", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    signInWithPasswordMock.mockReset();
    signInWithOAuthMock.mockReset();
    pushMock.mockReset();
    refreshMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("re-enables sign-in automatically after the 15-minute failed-attempt cooldown", async () => {
    vi.useFakeTimers();
    signInWithPasswordMock.mockResolvedValue({
      error: { message: "Invalid login credentials" },
    });

    render(<AuthForm mode="login" redirectTo="/dashboard" />);

    fireEvent.change(screen.getByLabelText("Email address"), {
      target: { value: "student@svit.edu.in" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "wrongpass1" },
    });

    const submitButton = screen.getByRole("button", { name: "Sign in" });

    for (let i = 0; i < 5; i += 1) {
      await act(async () => {
        fireEvent.submit(submitButton.closest("form")!);
      });
    }

    expect(submitButton).toBeDisabled();
    expect(screen.getByText(/temporarily paused for 15 minutes/i)).toBeInTheDocument();

    await act(async () => {
      vi.advanceTimersByTime(15 * 60 * 1000);
    });

    expect(submitButton).not.toBeDisabled();
  });

  it("links register consent checkbox to the public /privacy page and blocks OAuth without consent", () => {
    render(<AuthForm mode="register" redirectTo="/dashboard" />);

    expect(screen.getByRole("link", { name: /Privacy & DPDP Notice/i })).toHaveAttribute(
      "href",
      "/privacy",
    );

    fireEvent.click(screen.getByRole("button", { name: "GitHub" }));
    expect(signInWithOAuthMock).not.toHaveBeenCalled();
    expect(screen.getByText(/Accept the Terms and Privacy Notice/i)).toBeInTheDocument();
  });
});
