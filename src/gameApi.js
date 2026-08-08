import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';

import { db } from './firebase';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export const createCode = () =>
  Array.from(
    { length: 4 },
    () =>
      alphabet[Math.floor(Math.random() * alphabet.length)]
  ).join('');

const catalog = [
  {
    category: 'Moroccan Food',
    secretWord: 'Tajine Barkouk',
  },
  {
    category: 'Pizza Ingredients',
    secretWord: 'Tomato Sauce',
  },
  {
    category: 'Moroccan Streets',
    secretWord: 'Petit Taxi',
  },
  {
    category: 'Moroccan Memes',
    secretWord: 'Zmagri',
  },
  {
    category: 'Fast Food',
    secretWord: 'Chicken Nuggets',
  },
];

const shuffle = (array) =>
  [...array].sort(() => Math.random() - 0.5);


// ==========================
// CREATE ROOM
// ==========================

export async function createRoom({ uid, nickname }) {
  const roomId = createCode();

  await setDoc(doc(db, 'rooms', roomId), {
    status: 'lobby',
    hostId: uid,
    createdAt: serverTimestamp(),

    currentTurnIndex: 0,
    round: 0,

    playerOrder: [],
    playerCount: 1,
  });

  await setDoc(
    doc(db, 'rooms', roomId, 'players', uid),
    {
      nickname,
      joinedAt: serverTimestamp(),
    }
  );

  return roomId;
}


// ==========================
// JOIN ROOM
// ==========================

export async function joinRoom({
  roomId,
  uid,
  nickname,
}) {
  const roomRef = doc(db, 'rooms', roomId);

  await runTransaction(db, async (tx) => {
    const roomSnap = await tx.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error('Room not found.');
    }

    const room = roomSnap.data();

    if (room.status !== 'lobby') {
      throw new Error(
        'This game has already started.'
      );
    }

    if (room.playerCount >= 20) {
      throw new Error('Room is full.');
    }

    const playerRef = doc(
      db,
      'rooms',
      roomId,
      'players',
      uid
    );

    const playerSnap = await tx.get(playerRef);

    if (playerSnap.exists()) {
      return;
    }

    tx.set(playerRef, {
      nickname,
      joinedAt: serverTimestamp(),
    });

    tx.update(roomRef, {
      playerCount: room.playerCount + 1,
    });
  });
}

export async function leaveRoom({ roomId, uid }) {
  const roomRef = doc(db, 'rooms', roomId);
  const playerRef = doc(db, 'rooms', roomId, 'players', uid);
  const playersSnapshot = await getDocs(collection(db, 'rooms', roomId, 'players'));
  const remainingPlayerIds = playersSnapshot.docs.map(player => player.id).filter(playerId => playerId !== uid);

  await runTransaction(db, async tx => {
    const roomSnapshot = await tx.get(roomRef);
    const playerSnapshot = await tx.get(playerRef);
    if (!roomSnapshot.exists() || !playerSnapshot.exists()) return;
    const room = roomSnapshot.data();
    tx.delete(playerRef);
    const updates = { playerCount: remainingPlayerIds.length };
    if (room.hostId === uid && remainingPlayerIds.length > 0) updates.hostId = remainingPlayerIds[0];
    tx.update(roomRef, updates);
  });
}


// ==========================
// START GAME
// ==========================

export async function startGame(roomId, uid) {
  const roomRef = doc(db, 'rooms', roomId);
  // The browser SDK Transaction API only accepts a DocumentReference in tx.get.
  
  const playersSnap = await getDocs(
    collection(db, 'rooms', roomId, 'players')
  );
  const players = playersSnap.docs;

  if (players.length < 5) {
    throw new Error('At least 5 players are required.');
  }
  if (players.length > 20) {
    throw new Error('Maximum 20 players.');
  }

  await runTransaction(db, async (tx) => {
    const roomSnap = await tx.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error('Room not found.');
    }

    const room = roomSnap.data();

    if (room.hostId !== uid) {
      throw new Error(
        'Only the host can start the game.'
      );
    }

    if (room.status !== 'lobby') {
      throw new Error(
        'Game already started.'
      );
    }

    const playerIds = shuffle(
      players.map((p) => p.id)
    );

    const impostorId =
      playerIds[
        Math.floor(
          Math.random() * playerIds.length
        )
      ];

    const choice =
      catalog[
        Math.floor(
          Math.random() * catalog.length
        )
      ];

    const playerOrder = playerIds;

    tx.update(roomRef, {
      status: 'playing',

      category: choice.category,

      playerOrder,

      currentTurnIndex: 0,

      round: 1,

      playerCount: players.length,

      turnStartedAt: serverTimestamp(),
      turnEndsAt: Timestamp.fromMillis(Date.now() + 25_000),
    });

    // Private information
    for (const playerId of playerIds) {
      tx.update(doc(db, 'rooms', roomId, 'players', playerId), { isSpectator: false });
      tx.set(
        doc(
          db,
          'rooms',
          roomId,
          'private',
          playerId
        ),
        {
          role:
            playerId === impostorId
              ? 'impostor'
              : 'normal',

          ...(playerId === impostorId
            ? {}
            : {
                secretWord:
                  choice.secretWord,
              }),
        }
      );
    }

    // NOTE:
    // This is prototype-only.
    // Secret answer is stored here.
    tx.set(
      doc(
        db,
        'rooms',
        roomId,
        'game',
        'answer'
      ),
      {
        secretWord: choice.secretWord,
        impostorId,
      }
    );
  });
}


// ==========================
// SUBMIT WORD
// ==========================

export async function submitWord(
  roomId,
  uid,
  text
) {
  text = text
    .trim()
    .replace(/\s+/g, ' ');

  if (!text) {
    throw new Error(
      'Enter a word.'
    );
  }

  if (
    text.length > 48 ||
    text.split(' ').length > 5
  ) {
    throw new Error(
      'Use 1–5 words.'
    );
  }

  const roomRef = doc(db, 'rooms', roomId);

  await runTransaction(db, async (tx) => {
    const roomSnap = await tx.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error(
        'Room not found.'
      );
    }

    const room = roomSnap.data();

    if (room.status !== 'playing') {
      throw new Error(
        'Game is not accepting hints.'
      );
    }

    const currentPlayer = room.playerOrder[
      room.currentTurnIndex % room.playerOrder.length
    ];

    if (currentPlayer !== uid) {
      throw new Error(
        'It is not your turn.'
      );
    }

    const turnId = String(
      room.currentTurnIndex
    ).padStart(3, '0');

    const turnRef = doc(
      db,
      'rooms',
      roomId,
      'turns',
      turnId
    );

    const existingTurn =
      await tx.get(turnRef);

    if (existingTurn.exists()) {
      throw new Error(
        'Hint already submitted.'
      );
    }

    tx.set(turnRef, {
      turnIndex:
        room.currentTurnIndex,

      round: room.round,

      playerId: uid,

      text,

      createdAt:
        serverTimestamp(),
    });

    const nextIndex =
      room.currentTurnIndex + 1;

    const maxTurns =
      room.playerOrder.length * 2;

    if (nextIndex >= maxTurns) {
      tx.update(roomRef, {
        status: 'voting',
      });
    } else {
      tx.update(roomRef, {
        currentTurnIndex:
          nextIndex,

        round:
          Math.floor(
            nextIndex /
              room.playerOrder.length
          ) + 1,

        turnStartedAt: serverTimestamp(),
        turnEndsAt: Timestamp.fromMillis(Date.now() + 25_000),
      });
    }
  });
}


// ==========================
// EXPIRED TURN
// ==========================

export async function advanceExpiredTurn(roomId) {
  const roomRef = doc(db, 'rooms', roomId);

  await runTransaction(db, async (tx) => {
    const roomSnap = await tx.get(roomRef);
    if (!roomSnap.exists()) return;
    const room = roomSnap.data();
    if (room.status !== 'playing' || !room.turnEndsAt || room.turnEndsAt.toMillis() > Date.now()) return;

    const turnId = String(room.currentTurnIndex).padStart(3, '0');
    const turnRef = doc(db, 'rooms', roomId, 'turns', turnId);
    if ((await tx.get(turnRef)).exists()) return;

    tx.set(turnRef, {
      turnIndex: room.currentTurnIndex,
      round: room.round,
      playerId: room.playerOrder[room.currentTurnIndex % room.playerOrder.length],
      skipped: true,
      createdAt: serverTimestamp(),
    });

    const nextIndex = room.currentTurnIndex + 1;
    if (nextIndex >= room.playerOrder.length * 2) {
      tx.update(roomRef, { status: 'voting' });
    } else {
      tx.update(roomRef, {
        currentTurnIndex: nextIndex,
        round: Math.floor(nextIndex / room.playerOrder.length) + 1,
        turnStartedAt: serverTimestamp(),
        turnEndsAt: Timestamp.fromMillis(Date.now() + 25_000),
      });
    }
  });
}

// ==========================
// VOTE
// ==========================

export async function castVote(
  roomId,
  uid,
  suspectId
) {
  const roomRef = doc(db, 'rooms', roomId);

  await runTransaction(db, async (tx) => {
    const roomSnap =
      await tx.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error(
        'Room not found.'
      );
    }

    const room = roomSnap.data();

    if (room.status !== 'voting') {
      throw new Error(
        'Voting is not active.'
      );
    }

    if (
      !room.playerOrder.includes(
        suspectId
      )
    ) {
      throw new Error(
        'Invalid player.'
      );
    }

    if (suspectId === uid) {
      throw new Error(
        'You cannot vote yourself.'
      );
    }

    tx.set(
      doc(
        db,
        'rooms',
        roomId,
        'votes',
        uid
      ),
      {
        suspectId,

        castAt:
          serverTimestamp(),
      }
    );
  });
}


// ==========================
// REVEAL
// ==========================

export async function revealGame(
  roomId,
  uid
) {
  const roomRef =
    doc(db, 'rooms', roomId);
  // See startGame: browser transactions cannot read a collection directly.
  const votesSnap = await getDocs(
    collection(db, 'rooms', roomId, 'votes')
  );

  await runTransaction(db, async (tx) => {
    const roomSnap =
      await tx.get(roomRef);

    if (!roomSnap.exists()) {
      throw new Error(
        'Room not found.'
      );
    }

    const room = roomSnap.data();

    if (room.hostId !== uid) {
      throw new Error(
        'Only host can reveal.'
      );
    }

    if (room.status !== 'voting') {
      throw new Error(
        'Voting is not finished.'
      );
    }

    const answerSnap =
      await tx.get(
        doc(
          db,
          'rooms',
          roomId,
          'game',
          'answer'
        )
      );

    if (!answerSnap.exists()) {
      throw new Error(
        'Game answer not found.'
      );
    }

    const answer =
      answerSnap.data();

    const tally = {};

    votesSnap.forEach((vote) => {
      const suspect =
        vote.data().suspectId;

      tally[suspect] =
        (tally[suspect] || 0) + 1;
    });

    const accusedId =
      Object.keys(tally).sort(
        (a, b) =>
          tally[b] - tally[a]
      )[0] || null;

    tx.update(roomRef, {
      status: 'revealed',

      revealedSecret:
        answer.secretWord,

      impostorId:
        answer.impostorId,

      accusedId,

      impostorCaught:
        accusedId ===
        answer.impostorId,

      voteTally:
        tally,

      revealedAt:
        serverTimestamp(),
    });
  });
}

export async function resolveVote(roomId, uid) {
  const roomRef = doc(db, 'rooms', roomId);
  const [roomSnapshot, playersSnapshot, votesSnapshot, answerSnapshot] = await Promise.all([
    getDoc(roomRef),
    getDocs(collection(db, 'rooms', roomId, 'players')),
    getDocs(collection(db, 'rooms', roomId, 'votes')),
    getDoc(doc(db, 'rooms', roomId, 'game', 'answer')),
  ]);
  if (!roomSnapshot.exists() || !answerSnapshot.exists()) throw new Error('Game data is missing.');
  const room = roomSnapshot.data();
  if (room.hostId !== uid) throw new Error('Only the host can confirm the vote.');
  if (room.status !== 'voting') throw new Error('Voting is not active.');

  const activeIds = playersSnapshot.docs.filter(player => !player.data().isSpectator).map(player => player.id);
  const votes = votesSnapshot.docs.filter(vote => activeIds.includes(vote.id));
  if (votes.length < activeIds.length) throw new Error('Wait until every active player has voted.');

  const tally = {};
  votes.forEach(vote => {
    const suspectId = vote.data().suspectId;
    if (activeIds.includes(suspectId)) tally[suspectId] = (tally[suspectId] || 0) + 1;
  });
  const [ejectedId, votesForEjected = 0] = Object.entries(tally).sort(([, a], [, b]) => b - a)[0] || [null, 0];
  const hasMajority = ejectedId && votesForEjected > activeIds.length / 2;
  const answer = answerSnapshot.data();
  const batch = writeBatch(db);
  if (hasMajority) batch.update(doc(db, 'rooms', roomId, 'players', ejectedId), { isSpectator: true, eliminatedAt: serverTimestamp() });
  batch.update(roomRef, {
    status: 'revealed',
    revealedSecret: answer.secretWord,
    impostorId: answer.impostorId,
    accusedId: hasMajority ? ejectedId : null,
    impostorCaught: hasMajority && ejectedId === answer.impostorId,
    voteTally: tally,
    revealedAt: serverTimestamp(),
  });
  await batch.commit();
}

// Keeps the same room code and connected player roster, but clears everything
// that belongs to the finished round before returning to the lobby.
export async function playAgain(roomId, uid) {
  const roomRef = doc(db, 'rooms', roomId);
  const roomSnapshot = await getDoc(roomRef);
  if (!roomSnapshot.exists()) throw new Error('Room not found.');
  const room = roomSnapshot.data();
  if (room.hostId !== uid) throw new Error('Only the host can start another round.');
  if (room.status !== 'revealed') throw new Error('Finish the current round first.');

  const [turns, votes, privateDocs, gameDocs, players] = await Promise.all([
    getDocs(collection(db, 'rooms', roomId, 'turns')),
    getDocs(collection(db, 'rooms', roomId, 'votes')),
    getDocs(collection(db, 'rooms', roomId, 'private')),
    getDocs(collection(db, 'rooms', roomId, 'game')),
    getDocs(collection(db, 'rooms', roomId, 'players')),
  ]);

  const batch = writeBatch(db);
  turns.docs.forEach(item => batch.delete(item.ref));
  votes.docs.forEach(item => batch.delete(item.ref));
  privateDocs.docs.forEach(item => batch.delete(item.ref));
  gameDocs.docs.forEach(item => batch.delete(item.ref));
  players.docs.forEach(item => batch.update(item.ref, { isSpectator: false, eliminatedAt: deleteField() }));
  batch.update(roomRef, {
    status: 'lobby',
    category: deleteField(),
    playerOrder: [],
    currentTurnIndex: 0,
    round: 0,
    turnStartedAt: deleteField(),
    turnEndsAt: deleteField(),
    startedAt: deleteField(),
    revealedSecret: deleteField(),
    impostorId: deleteField(),
    accusedId: deleteField(),
    impostorCaught: deleteField(),
    voteTally: deleteField(),
    revealedAt: deleteField(),
  });
  await batch.commit();
}


// ==========================
// REALTIME
// ==========================

export function subscribeRoom(
  roomId,
  uid,
  setState
) {
  let room = null;
  let players = [];
  let turns = [];
  let votes = [];
  let privateState = null;

  const publish = () => {
    setState({
      room,
      players,
      turns,
      votes,
      privateState,
      loading: !room,
    });
  };

  const unsubscribers = [
    onSnapshot(
      doc(db, 'rooms', roomId),
      (snap) => {
        room = snap.exists()
          ? {
              id: snap.id,
              ...snap.data(),
            }
          : null;

        publish();
      }
    ),

    onSnapshot(
      collection(
        db,
        'rooms',
        roomId,
        'players'
      ),
      (snap) => {
        players =
          snap.docs.map((x) => ({
            id: x.id,
            ...x.data(),
          }));

        publish();
      }
    ),

    onSnapshot(
      collection(db, 'rooms', roomId, 'votes'),
      (snap) => {
        votes = snap.docs.map(item => ({ id: item.id, ...item.data() }));
        publish();
      }
    ),

    onSnapshot(
      collection(
        db,
        'rooms',
        roomId,
        'turns'
      ),
      (snap) => {
        turns =
          snap.docs
            .map((x) => ({
              id: x.id,
              ...x.data(),
            }))
            .sort(
              (a, b) =>
                a.turnIndex -
                b.turnIndex
            );

        publish();
      }
    ),

    onSnapshot(
      doc(
        db,
        'rooms',
        roomId,
        'private',
        uid
      ),
      (snap) => {
        privateState =
          snap.exists()
            ? snap.data()
            : null;

        publish();
      }
    ),
  ];

  return () =>
    unsubscribers.forEach(
      (unsubscribe) =>
        unsubscribe()
    );
}
