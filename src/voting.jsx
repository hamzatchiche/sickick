import React from 'react';

export default function Voting({
  players,
  uid,
  votes = [],
  onVote,
  busy,
  isHost,
  onResolve,
}) {
  const myVote = votes.find((vote) => vote.voterId === uid);
  const alreadyVoted = !!myVote;

  const activePlayers = players.filter(
    (player) => !player.isSpectator
  );

  const totalVotes = votes.length;
  const totalPlayers = activePlayers.length;
  const remaining = totalPlayers - totalVotes;

  return (
    <section className="panel">
      <h2>Who is the Impostor?</h2>

      <p className="muted">
        Discuss with the players and choose who you think
        is the Impostor.
      </p>

      <div className="status">
        <span>
          Votes cast: <b>{totalVotes}/{totalPlayers}</b>
        </span>

        <span>
          {remaining > 0
            ? `Waiting for ${remaining} player${remaining === 1 ? '' : 's'}…`
            : 'Everyone has voted!'}
        </span>
      </div>

      {alreadyVoted && (
        <div className="panel">
          <strong>✓ Vote submitted</strong>
          <p className="muted">
            Waiting for the other players...
          </p>
        </div>
      )}

      <div className="vote-grid">
        {!alreadyVoted &&
          activePlayers
            .filter((player) => player.id !== uid)
            .map((player) => (
              <button
                key={player.id}
                disabled={busy}
                onClick={() => onVote(player.id)}
              >
                🕵️ {player.nickname}
              </button>
            ))}
      </div>

      {!alreadyVoted && (
        <button
          className="secondary"
          disabled={busy}
          onClick={() => onVote('SKIP')}
        >
          Skip Vote
        </button>
      )}

      {isHost && (
        <button
          disabled={busy || totalVotes < totalPlayers}
          onClick={onResolve}
        >
          Confirm ejection
        </button>
      )}
    </section>
  );
}