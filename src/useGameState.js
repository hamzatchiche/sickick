import { useEffect, useState } from 'react';
import { subscribeRoom } from './gameActions';

export function useGameState(roomId, uid) {
  const [state, setState] = useState({
    room: null,
    players: [],
    turns: [],
    privateState: null,
    votes: [],
    loading: true,
  });

  useEffect(() => {
    if (!roomId || !uid) return;

    const unsubscribe = subscribeRoom(
      roomId,
      uid,
      setState
    );

    return unsubscribe;
  }, [roomId, uid]);

  return state;
}