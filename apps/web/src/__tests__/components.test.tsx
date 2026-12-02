import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { LandingPage } from "../pages/LandingPage";
import { JoinPage } from "../pages/JoinPage";
import { NumberDetectiveGame } from "../games/number-detective/NumberDetectiveGame";
import { useIdentityStore } from "../stores/identityStore";

describe("Frontend Component Tests", () => {
  it("renders LandingPage with tagline and all 8 game previews", () => {
    render(
      <LandingPage
        onCreateRoom={async () => {}}
        onNavigateJoin={() => {}}
      />
    );

    expect(screen.getAllByText(/BRAIN BRAWL/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Destroy your friends\./i)).toBeInTheDocument();
    expect(screen.getByText("Number Detective")).toBeInTheDocument();
    expect(screen.getByText("Mind Trap")).toBeInTheDocument();
    expect(screen.getByText("Pattern Master")).toBeInTheDocument();
    expect(screen.getByText("Memory Clash")).toBeInTheDocument();
    expect(screen.getByText("Math Panic")).toBeInTheDocument();
    expect(screen.getByText("Logic Duel")).toBeInTheDocument();
    expect(screen.getByText("Reflex Royale")).toBeInTheDocument();
    expect(screen.getByText("Odd One Out")).toBeInTheDocument();
  });

  it("normalizes room code input on JoinPage and validates nickname", () => {
    useIdentityStore.getState().setNickname("Tester");
    const onJoin = vi.fn(async () => {});
    render(<JoinPage initialCode="ab-c234" onJoinRoom={onJoin} onBack={() => {}} />);

    const codeInput = screen.getByLabelText(/Room Code/i) as HTMLInputElement;
    expect(codeInput.value).toBe("ABC234");

    fireEvent.click(screen.getByRole("button", { name: /Join Room/i }));
    expect(onJoin).toHaveBeenCalledWith("ABC234");
  });

  it("submits selected option in NumberDetectiveGame", () => {
    const onSubmit = vi.fn();
    render(
      <NumberDetectiveGame
        roundId="r1"
        submitted={false}
        onSubmit={onSubmit}
        question={{
          gameId: "number-detective",
          difficulty: "easy",
          sequence: [2, 4, 6, 8, null],
          options: [9, 10, 12, 14],
        }}
      />
    );

    fireEvent.click(screen.getByText("10"));
    expect(onSubmit).toHaveBeenCalledWith(10);
  });
});
