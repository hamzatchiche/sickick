import { useEffect, useState } from 'react';
import { auth, ensureSignedIn } from './firebase';
import { useGameState } from './useGameState';
import Voting from './voting.jsx';

import {
  advanceExpiredTurn,
  castVote,
  createRoom,
  joinRoom,
  leaveRoom,
  playAgain,
  resolveVote,
  startGame,
  submitWord,
} from './gameActions';

const cleanWord = (value = '') =>
  value.trim().replace(/\s+/g, ' ');

function SecretCard({ room, privateState }) {
  if (room.status === 'lobby') {
    return (
      <div className="panel">
        <h2>Waiting for the host</h2>
        <p className="muted">
          Invite 5–20 players, then the host can start the game.
        </p>
      </div>
    );
  }

  const isImpostor = privateState?.role === 'impostor';

  return (
    <div className="secret">
      <span>Category</span>
      <strong>{room.category}</strong>

      <span style={{ marginTop: 8 }}>Secret Word</span>

      {isImpostor ? (
        <>
          <strong className="masked">???</strong>
          <small>You are imposter. Blend in.</small>
        </>
      ) : (
        <strong>
          {privateState?.secretWord || 'Loading…'}
        </strong>
      )}
    </div>
  );
}

function Board({ turns, players }) {
  const names = Object.fromEntries(
    players.map((player) => [player.id, player.nickname])
  );

  return (
    <div className="panel">
      <h2>Shared hint wall</h2>

      {turns.length ? (
        <div className="cards">
          {turns.map((turn) => (
            <article
              key={turn.id}
              className={turn.skipped ? 'skip' : ''}
            >
              <small>
                Round {turn.round} ·{' '}
                {names[turn.playerId] || 'Player'}
              </small>

              <strong>
                {turn.skipped
                  ? '⏱️ Time Expired'
                  : turn.text}
              </strong>
            </article>
          ))}
        </div>
      ) : (
        <p className="muted">
          The recipe begins with the first turn.
        </p>
      )}
    </div>
  );
}

function PlayerList({ players }) {
  return (
    <div className="panel">
      <h2>
        Players ({players.length}/20)
      </h2>

      <div className="cards">
        {players.map((player) => (
          <article key={player.id}>
            <small>Player</small>
            <strong>{player.nickname}</strong>
          </article>
        ))}
      </div>
    </div>
  );
}

function RevealScreen({
  room,
  players,
  host,
  busy,
  act,
}) {
  const impostor = players.find(
    (player) => player.id === room.impostorId
  );

  const crewmatesWon = room.gameWinner === 'crewmates';

  return (
    <div className="panel">
      <p className="eyebrow">
        ROUND COMPLETE
      </p>

      <h2 style={{ fontSize: '1.8rem' }}>
        {crewmatesWon
          ? '🎉 The Impostor was caught!'
          : '😈 The Impostor wins!'}
      </h2>

      <p className="muted">
        {crewmatesWon
          ? 'The players successfully identified the Impostor.'
          : 'The players eliminated the wrong person.'}
      </p>

      <div className="secret">
        <span>Secret Word</span>
        <strong>{room.revealedSecret}</strong>

        <span style={{ marginTop: 8 }}>
          Impostor
        </span>

        <strong>
          {impostor?.nickname || 'Unknown player'}
        </strong>
      </div>

      {room.accusedId && (
        <p className="muted">
          Ejected:{' '}
          <strong>
            {players.find(
              (player) =>
                player.id === room.accusedId
            )?.nickname || 'Unknown'}
          </strong>
        </p>
      )}

      {host ? (
        <button
          disabled={busy}
          onClick={() =>
            act(() => playAgain(room.id))
          }
        >
          Play Again
        </button>
      ) : (
        <p className="muted">
          Waiting for the host to start another game…
        </p>
      )}
    </div>
  );
}

function Game({
  roomId,
  uid,
  leave,
}) {
  const {
    room,
    players,
    turns,
    votes,
    privateState,
    loading,
  } = useGameState(roomId, uid);

  const [word, setWord] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(
      () => setNow(Date.now()),
      500
    );

    return () => clearInterval(timer);
  }, []);

  const activePlayers = players.filter(
    (player) => !player.isSpectator
  );

  const activeIds =
    room?.playerOrder?.filter(
      (id) =>
        !(room.eliminatedPlayers || []).includes(id)
    ) || [];

  const currentId =
    activeIds.length > 0
      ? activeIds[
          room.currentTurnIndex % activeIds.length
        ]
      : null;

  const myTurn =
    room?.status === 'playing' &&
    currentId === uid;

  const seconds = room?.turnEndsAt
    ? Math.max(
        0,
        Math.ceil(
          (room.turnEndsAt.toMillis() - now) / 1000
        )
      )
    : 0;

  useEffect(() => {
    if (
      room?.status === 'playing' &&
      seconds === 0
    ) {
      advanceExpiredTurn(roomId).catch(() => {});
    }
  }, [
    room?.status,
    seconds,
    roomId,
  ]);

  const act = async (fn) => {
    setError('');
    setBusy(true);

    try {
      await fn();
    } catch (e) {
      setError(
        e?.message || 'Something went wrong.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading || !room) {
    return (
      <div className="shell">
        <div className="panel">
          <p className="muted">
            Joining room…
          </p>
        </div>
      </div>
    );
  }

  const host = room.hostId === uid;

  const handleLeave = () => {
    act(async () => {
      await leaveRoom({
        roomId,
        uid,
      });

      localStorage.removeItem('lk-room');
      leave();
    });
  };

  /*
   * ============================
   * REVEALED
   * ============================
   */

  if (room.status === 'revealed') {
    return (
      <div className="shell">
        <header>
          <div>
            <p className="eyebrow">
              REVEALED
            </p>

            <h2>
              ROOM {roomId}
            </h2>
          </div>

          <button
            className="ghost"
            onClick={handleLeave}
          >
            Leave
          </button>
        </header>

        <RevealScreen
          room={room}
          players={players}
          host={host}
          busy={busy}
          act={act}
        />

        {error && (
          <p className="error">
            {error}
          </p>
        )}
      </div>
    );
  }

  /*
   * ============================
   * VOTING
   * ============================
   */

  if (room.status === 'voting') {
    return (
      <div className="shell">
        <header>
          <div>
            <p className="eyebrow">
              L-KHADBA3
            </p>

            <h2>
              ROOM {roomId}
            </h2>
          </div>

          <button
            className="ghost"
            onClick={handleLeave}
          >
            Leave
          </button>
        </header>

        <Voting
          players={activePlayers}
          uid={uid}
          votes={votes}
          busy={busy}
          isHost={host}
          onVote={(suspectId) =>
            act(() =>
              castVote(
                roomId,
                uid,
                suspectId
              )
            )
          }
          onResolve={() =>
            act(() =>
              resolveVote(
                roomId,
                uid
              )
            )
          }
        />

        {error && (
          <p className="error">
            {error}
          </p>
        )}
      </div>
    );
  }

  /*
   * ============================
   * MAIN GAME
   * ============================
   */

  return (
    <div className="shell">
      <header>
        <div>
          <p className="eyebrow">
            ROOM
          </p>

          <h2>{roomId}</h2>
        </div>

        <button
          className="ghost"
          onClick={handleLeave}
        >
          Leave
        </button>
      </header>

      {room.status === 'lobby' && (
        <>
          <p className="eyebrow">
            MOROCCAN PARTY GAME
          </p>

          <h1>
            sickick
          </h1>

          <p className="muted">
            Find the fake word master.
          </p>

          <PlayerList
            players={players}
          />

          <div className="panel">
            <h2>
              Waiting for the host
            </h2>

            <p className="muted">
              Share this room code with your
              friends:
            </p>

            <div
              style={{
                textAlign: 'center',
                fontSize: '2rem',
                fontWeight: 800,
                letterSpacing: '0.2em',
                color: '#a63c20',
                margin: '12px 0',
              }}
            >
              {roomId}
            </div>

            {host && (
              <button
                disabled={
                  players.length < 5 ||
                  busy
                }
                onClick={() =>
                  act(() =>
                    startGame(
                      roomId,
                      uid
                    )
                  )
                }
              >
                Start Game
              </button>
            )}

            {players.length < 5 && (
              <p className="muted">
                At least 5 players are needed.
              </p>
            )}
          </div>

          {error && (
            <p className="error">
              {error}
            </p>
          )}
        </>
      )}

      {room.status === 'playing' && (
        <>
          <div className="status">
            <span>
              ROUND{' '}
              <b>
                {room.round}/2
              </b>
            </span>

            <span>
              ⏱️{' '}
              <b>
                {seconds}s
              </b>
            </span>
          </div>

          <SecretCard
            room={room}
            privateState={privateState}
          />

          <Board
            turns={turns}
            players={players}
          />

          <div className="panel turn">
            {myTurn ? (
              <>
                <h2>
                  Your turn
                </h2>

                <p className="muted">
                  Give one clever hint without
                  revealing the secret.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();

                    const text =
                      cleanWord(word);

                    if (!text) {
                      setError(
                        'Enter a hint.'
                      );
                      return;
                    }

                    if (
                      text.split(' ').length >
                      5
                    ) {
                      setError(
                        'Use 1–5 words.'
                      );
                      return;
                    }

                    act(async () => {
                      await submitWord(
                        roomId,
                        uid,
                        text
                      );

                      setWord('');
                    });
                  }}
                >
                  <input
                    value={word}
                    onChange={(e) =>
                      setWord(e.target.value)
                    }
                    maxLength={48}
                    placeholder="e.g. Pepperoni"
                    autoFocus
                  />

                  <button
                    disabled={
                      busy ||
                      !word.trim()
                    }
                  >
                    Submit Hint
                  </button>
                </form>
              </>
            ) : (
              <>
                <h2>
                  {players.find(
                    (player) =>
                      player.id === currentId
                  )?.nickname ||
                    'A player'}
                  's turn
                </h2>

                <p className="muted">
                  Wait for the current player
                  to submit their hint.
                </p>
              </>
            )}
          </div>

          <div className="panel">
            <h2>
              Players
            </h2>

            <div className="cards">
              {activePlayers.map(
                (player) => (
                  <article
                    key={player.id}
                    className={
                      player.id === currentId
                        ? ''
                        : undefined
                    }
                  >
                    <small>
                      {player.id === currentId
                        ? 'CURRENT TURN'
                        : 'PLAYER'}
                    </small>

                    <strong>
                      {player.nickname}
                    </strong>
                  </article>
                )
              )}
            </div>
          </div>
        </>
      )}

      {error && (
        <p className="error">
          {error}
        </p>
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] =
    useState(auth.currentUser);

  const [nickname, setNickname] =
    useState('');

  const [code, setCode] =
    useState('');

  const [roomId, setRoomId] =
    useState(
      localStorage.getItem('lk-room') || ''
    );

  const [error, setError] =
    useState('');

  useEffect(() => {
    const unsubscribe =
      auth.onAuthStateChanged(
        setUser
      );

    return unsubscribe;
  }, []);

  useEffect(() => {
    ensureSignedIn().catch(
      (e) => setError(e.message)
    );
  }, []);

  const enter = async (mode) => {
    setError('');

    const name =
      cleanWord(nickname);

    if (!name) {
      setError(
        'Choose a nickname first.'
      );
      return;
    }

    if (!user) {
      setError(
        'Connecting to Firebase…'
      );
      return;
    }

    try {
      let id;

      if (mode === 'create') {
        id = await createRoom({
          uid: user.uid,
          nickname: name,
        });
      } else {
        const roomCode =
          code.trim().toUpperCase();

        if (roomCode.length !== 4) {
          throw new Error(
            'Room code must contain 4 letters.'
          );
        }

        await joinRoom({
          roomId: roomCode,
          uid: user.uid,
          nickname: name,
        });

        id = roomCode;
      }

      localStorage.setItem(
        'lk-room',
        id
      );

      setRoomId(id);
    } catch (e) {
      setError(
        e?.message ||
          'Could not enter room.'
      );
    }
  };

  if (roomId && user) {
    return (
      <Game
        roomId={roomId}
        uid={user.uid}
        leave={() => {
          localStorage.removeItem(
            'lk-room'
          );

          setRoomId('');
        }}
      />
    );
  }

  return (
    <div className="shell landing">
      <p className="eyebrow">
        MOROCCAN PARTY GAME
      </p>

      <h1>
        sickick
      </h1>

      <p>
        Give clever hints. Find the fake
        word master.
      </p>

      <div className="panel">
        <h2>
          Join the game
        </h2>

        <input
          value={nickname}
          onChange={(e) =>
            setNickname(e.target.value)
          }
          placeholder="Your nickname"
          maxLength={20}
        />

        <button
          onClick={() =>
            enter('create')
          }
        >
          Create Room
        </button>

        <p
          className="muted"
          style={{
            textAlign: 'center',
            margin: '10px 0',
          }}
        >
          or join an existing room
        </p>

        <div className="join">
          <input
            value={code}
            onChange={(e) =>
              setCode(
                e.target.value
                  .toUpperCase()
                  .replace(
                    /[^A-Z]/g,
                    ''
                  )
              )
            }
            placeholder="Room code"
            maxLength={4}
          />

          <button
            className="secondary"
            onClick={() =>
              enter('join')
            }
          >
            Join
          </button>
        </div>
      </div>

      {error && (
        <p className="error">
          {error}
        </p>
      )}
    </div>
  );
}