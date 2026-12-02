import { MotionConfig } from "motion/react";
import { useEffect, useState } from "react";
import { ReconnectionOverlay, ToastViewport } from "../components/ui/FeedbackOverlays";
import { multiplayer } from "../multiplayer/colyseusClient";
import { JoinPage } from "../pages/JoinPage";
import { LandingPage } from "../pages/LandingPage";
import { LobbyPage } from "../pages/LobbyPage";
import { MatchArenaPage } from "../pages/MatchArenaPage";
import { ResultsPage } from "../pages/ResultsPage";
import { useIdentityStore } from "../stores/identityStore";
import { useMatchStore } from "../stores/matchStore";

export function App() {
  const roomId = useMatchStore((s) => s.roomId);
  const phase = useMatchStore((s) => s.phase);
  const matchCompleted = useMatchStore((s) => s.matchCompleted);

  const [initialJoinCode] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return params.get("join") || "";
  });

  const [viewMode, setViewMode] = useState<"landing" | "join">(() =>
    initialJoinCode ? "join" : "landing"
  );

  // Attempt automatic reconnection if page reloaded mid-room
  useEffect(() => {
    if (multiplayer.getSavedReconnectSession()) {
      void multiplayer.tryReconnectSavedSession();
    }
  }, []);

  const getIdentity = () => {
    const st = useIdentityStore.getState();
    return {
      nickname: st.nickname.trim(),
      avatarId: st.avatarId,
      playerToken: st.playerToken,
    };
  };

  const handleCreateRoom = async () => {
    await multiplayer.createRoom(getIdentity());
  };

  const handleJoinRoom = async (code: string) => {
    await multiplayer.joinRoomByCode(code, getIdentity());
    if (typeof window !== "undefined" && window.location.search.includes("join=")) {
      window.history.replaceState({}, "", window.location.pathname);
    }
  };

  let screen = (
    <LandingPage
      onCreateRoom={handleCreateRoom}
      onNavigateJoin={() => setViewMode("join")}
    />
  );

  if (roomId) {
    if (phase === "MATCH_RESULTS" || phase === "REMATCH_PENDING") {
      screen = matchCompleted ? <ResultsPage /> : <LobbyPage />;
    } else if (phase === "WAITING_FOR_PLAYERS" || phase === "WAITING_FOR_READY") {
      screen = <LobbyPage />;
    } else {
      screen = <MatchArenaPage />;
    }
  } else if (viewMode === "join") {
    screen = (
      <JoinPage
        initialCode={initialJoinCode}
        onJoinRoom={handleJoinRoom}
        onBack={() => setViewMode("landing")}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <ToastViewport />
      <ReconnectionOverlay
        onRetry={() => void multiplayer.tryReconnectSavedSession()}
        onLeave={() => {
          void multiplayer.leaveRoom();
          setViewMode("landing");
        }}
      />
      {screen}
    </MotionConfig>
  );
}

export default App;
