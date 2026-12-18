import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/useAuth";
import { playersApi } from "@/lib/api";

export default function Profile() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  useEffect(() => {
    async function fetchMyPlayer() {
      try {
        const player = await playersApi.getMyPlayer();

        navigate(`/player/${player.PlayerID}/profile`, {
          replace: true,
        });
      } catch (error) {
        console.error("Failed to fetch player:", error);
      }
    }

fetchMyPlayer();
  }, [currentUser, navigate]);

  return null;
}
