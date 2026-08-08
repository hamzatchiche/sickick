import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';

import { db } from './firebase';

const TURN_MS = 25_000;
const MIN_PLAYERS = 5;
const MAX_PLAYERS = 20;
const ROUNDS_PER_GAME = 2;

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export const CATALOG = [
  { category: 'Moroccan Food', secretWord: 'Tajine Barkouk' },
  { category: 'Moroccan Food', secretWord: 'Couscous Tfaya' },
  { category: 'Moroccan Food', secretWord: 'Harira' },
  { category: 'Moroccan Food', secretWord: 'Pastilla' },
  { category: 'Moroccan Food', secretWord: 'Msemen' },
  { category: 'Moroccan Food', secretWord: 'Baghrir' },
  { category: 'Moroccan Food', secretWord: 'Rfissa' },
  { category: 'Moroccan Food', secretWord: 'Tanjia' },
  { category: 'Moroccan Food', secretWord: 'Bastilla' },
  { category: 'Moroccan Food', secretWord: 'Maakouda' },

  { category: 'Pizza Ingredients', secretWord: 'Tomato Sauce' },
  { category: 'Pizza Ingredients', secretWord: 'Mozzarella' },
  { category: 'Pizza Ingredients', secretWord: 'Pepperoni' },
  { category: 'Pizza Ingredients', secretWord: 'Mushrooms' },
  { category: 'Pizza Ingredients', secretWord: 'Olives' },
  { category: 'Pizza Ingredients', secretWord: 'Pineapple' },
  { category: 'Pizza Ingredients', secretWord: 'Tuna' },

  { category: 'Moroccan Streets', secretWord: 'Petit Taxi' },
  { category: 'Moroccan Streets', secretWord: 'Grand Taxi' },
  { category: 'Moroccan Streets', secretWord: 'Derb' },
  { category: 'Moroccan Streets', secretWord: 'Medina' },
  { category: 'Moroccan Streets', secretWord: 'Souk' },
  { category: 'Moroccan Streets', secretWord: 'Bab Boujloud' },
  { category: 'Moroccan Streets', secretWord: 'Jemaa el-Fna' },

  { category: 'Moroccan Memes', secretWord: 'Zmagri' },
  { category: 'Moroccan Memes', secretWord: 'Hchouma' },
  { category: 'Moroccan Memes', secretWord: 'Aji Nchof' },
  { category: 'Moroccan Memes', secretWord: 'Safi Baraka' },
  { category: 'Moroccan Memes', secretWord: 'Mabrouk' },
  { category: 'Moroccan Memes', secretWord: 'Wach Katkhawer' },
  { category: 'Moroccan Memes', secretWord: 'Sber Chwiya' },

  { category: 'Fast Food', secretWord: 'Chicken Nuggets' },
  { category: 'Fast Food', secretWord: 'Burger' },
  { category: 'Fast Food', secretWord: 'French Fries' },
  { category: 'Fast Food', secretWord: 'Tacos' },
  { category: 'Fast Food', secretWord: 'Hot Dog' },
  { category: 'Fast Food', secretWord: 'Fried Chicken' },
  { category: 'Fast Food', secretWord: 'Ketchup' },

  { category: 'Moroccan Places', secretWord: 'Marrakech' },
  { category: 'Moroccan Places', secretWord: 'Casablanca' },
  { category: 'Moroccan Places', secretWord: 'Chefchaouen' },
  { category: 'Moroccan Places', secretWord: 'Agadir' },
  { category: 'Moroccan Places', secretWord: 'Tangier' },
  { category: 'Moroccan Places', secretWord: 'Rabat' },
  { category: 'Moroccan Places', secretWord: 'Ifrane' },

  { category: 'Drinks', secretWord: 'Mint Tea' },
  { category: 'Drinks', secretWord: 'Avocado Juice' },
  { category: 'Drinks', secretWord: 'Orange Juice' },
  { category: 'Drinks', secretWord: 'Panaché' },
  { category: 'Drinks', secretWord: 'Café Noir' },

  { category: 'Moroccan Culture', secretWord: 'Djellaba' },
  { category: 'Moroccan Culture', secretWord: 'Caftan' },
  { category: 'Moroccan Culture', secretWord: 'Babouche' },
  { category: 'Moroccan Culture', secretWord: 'Ramadan' },
  { category: 'Moroccan Culture', secretWord: 'Hammam' },
  { category: 'Moroccan Culture', secretWord: 'Gnawa' },
];

export const createCode = () =>
  Array.from(
    { length: 4 },
    () => alphabet[Math.floor(Math.random() * alphabet.length)]
  ).join('');

const roomRef = (roomId) =>
  doc(db, 'rooms', String(roomId).trim().toUpperCase());

const playerRef = (roomId, uid) =>
  doc(db, 'rooms', String(roomId).trim().toUpperCase(), 'players', uid);

const privateRef = (roomId, uid) =>
  doc(db, 'rooms', String(roomId).trim().toUpperCase(), 'private', uid);

const turnCollection = (roomId) =>
  collection(db, 'rooms', String(roomId).trim().toUpperCase(), 'turns');

const voteCollection = (roomId) =>
  collection(db, 'rooms', String(roomId).trim().toUpperCase(), 'votes');

const randomItem = (array) =>
  array[Math.floor(Math.random() * array.length)];

const shuffle = (array) => {
  const result = [...array];

  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
};

const getActiveIds = (room) =>
  (room.playerOrder || []).filter(
    (uid) => !(room.eliminatedPlayers || []).includes(uid)
  );

const getRoundNumber = (turnIndex, playerCount) =>
  Math.floor(turnIndex / playerCount) + 1;

const getTurnEndsAt = () =>
  Date.now() + TURN_MS;

/* =========================================================
   CREATE ROOM
========================================================= */

export async function createRoom({ uid, nickname }) {
  const roomId = createCode();

  await setDoc(roomRef(roomId), {
    status: 'lobby',
    hostId: uid,

    createdAt: serverTimestamp(),

    category: null,
    secretWord: null,

    currentTurnIndex: 0,
    round: 0,

    playerOrder: [uid],
    eliminatedPlayers: [],

    playerCount: 1,

    impostorId: null,
    accusedId: null,

    voteTally: {},

    gameWinner: null,
    revealedSecret: null,

    startedAt: null,
    revealedAt: null,
  });

  await setDoc(playerRef(roomId, uid), {
    nickname,
    joinedAt: serverTimestamp(),
    isSpectator: false,
    connected: true,
  });

  return roomId;
}

/* =========================================================
   JOIN ROOM
========================================================= */

export async function joinRoom({ roomId, uid, nickname }) {
  const normalizedRoom = roomId.trim().toUpperCase();

  await runTransaction(db, async (tx) => {
    const ref = roomRef(normalizedRoom);

    const roomSnap = await tx.get(ref);

    if (!roomSnap.exists()) {
      throw new Error('Room not found.');
    }

    const room = roomSnap.data();

    if (room.status !== 'lobby') {
      throw new Error('This game has already started.');
    }

    if ((room.playerCount || 0) >= MAX_PLAYERS) {
      throw new Error('This room is full.');
    }

    const existingPlayer = await tx.get(
      playerRef(normalizedRoom, uid)
    );

    if (existingPlayer.exists()) {
      return;
    }

    const newOrder = [
      ...(room.playerOrder || []),
      uid,
    ];

    tx.set(
      playerRef(normalizedRoom, uid),
      {
        nickname,
        joinedAt: serverTimestamp(),
        isSpectator: false,
        connected: true,
      }
    );

    tx.update(ref, {
      playerOrder: newOrder,
      playerCount: newOrder.length,
    });
  });

  return true;
}

/* =========================================================
   LEAVE ROOM
========================================================= */

export async function leaveRoom({ roomId, uid }) {
  const normalizedRoom = roomId.trim().toUpperCase();

  await runTransaction(db, async (tx) => {
    const ref = roomRef(normalizedRoom);

    const roomSnap = await tx.get(ref);

    if (!roomSnap.exists()) {
      return;
    }

    const room = roomSnap.data();

    const newOrder = (room.playerOrder || []).filter(
      (id) => id !== uid
    );

    const newEliminated = (
      room.eliminatedPlayers || []
    ).filter((id) => id !== uid);

    tx.update(ref, {
      playerOrder: newOrder,
      eliminatedPlayers: newEliminated,
      playerCount: newOrder.length,
    });

    tx.delete(playerRef(normalizedRoom, uid));
  });
}

/* =========================================================
   START GAME
========================================================= */

export async function startGame(roomId, uid) {
  const normalizedRoom = roomId.trim().toUpperCase();

  await runTransaction(db, async (tx) => {
    const ref = roomRef(normalizedRoom);

    const roomSnap = await tx.get(ref);

    if (!roomSnap.exists()) {
      throw new Error('Room not found.');
    }

    const room = roomSnap.data();

    if (room.hostId !== uid) {
      throw new Error('Only the host can start the game.');
    }

    if (room.status !== 'lobby') {
      throw new Error('Game already started.');
    }

    const playersSnap = await tx.get(
      collection(db, 'rooms', normalizedRoom, 'players')
    );

    const players = playersSnap.docs;

    if (players.length < MIN_PLAYERS) {
      throw new Error(
        `At least ${MIN_PLAYERS} players are required.`
      );
    }

    if (players.length > MAX_PLAYERS) {
      throw new Error('Maximum 20 players allowed.');
    }

    const playerOrder = shuffle(
      players.map((player) => player.id)
    );

    const impostorId = randomItem(playerOrder);

    const secret = randomItem(CATALOG);

    const endsAt = getTurnEndsAt();

    tx.update(ref, {
      status: 'playing',

      category: secret.category,

      currentTurnIndex: 0,
      round: 1,

      playerOrder,
      eliminatedPlayers: [],

      playerCount: playerOrder.length,

      impostorId,

      accusedId: null,
      voteTally: {},

      gameWinner: null,
      revealedSecret: null,

      turnEndsAt: new Date(endsAt),
      startedAt: serverTimestamp(),
      revealedAt: null,
    });

    for (const playerId of playerOrder) {
      tx.set(
        privateRef(normalizedRoom, playerId),
        {
          role:
            playerId === impostorId
              ? 'impostor'
              : 'normal',

          secretWord:
            playerId === impostorId
              ? null
              : secret.secretWord,

          category: secret.category,
        }
      );
    }
  });

  return true;
}

/* =========================================================
   SUBMIT WORD
========================================================= */

export async function submitWord(
  roomId,
  uid,
  text
) {
  const normalizedRoom = roomId.trim().toUpperCase();

  const clean = String(text || '')
    .trim()
    .replace(/\s+/g, ' ');

  if (!clean) {
    throw new Error('Enter a hint.');
  }

  if (clean.length > 48) {
    throw new Error(
      'Your hint cannot exceed 48 characters.'
    );
  }

  if (clean.split(' ').length > 5) {
    throw new Error('Use 1–5 words.');
  }

  await runTransaction(db, async (tx) => {
    const ref = roomRef(normalizedRoom);

    const roomSnap = await tx.get(ref);

    if (!roomSnap.exists()) {
      throw new Error('Room not found.');
    }

    const room = roomSnap.data();

    if (room.status !== 'playing') {
      throw new Error(
        'The game is not accepting hints.'
      );
    }

    const activeIds = getActiveIds(room);

    if (!activeIds.length) {
      throw new Error('No active players.');
    }

    const currentPlayer =
      activeIds[
        room.currentTurnIndex % activeIds.length
      ];

    if (currentPlayer !== uid) {
      throw new Error("It's not your turn.");
    }

    const turnId = String(
      room.currentTurnIndex
    ).padStart(3, '0');

    const refTurn = doc(
      db,
      'rooms',
      normalizedRoom,
      'turns',
      turnId
    );

    const existingTurn = await tx.get(refTurn);

    if (existingTurn.exists()) {
      throw new Error(
        'This turn has already been completed.'
      );
    }

    tx.set(refTurn, {
      turnIndex: room.currentTurnIndex,
      round: room.round,
      playerId: uid,
      text: clean,
      skipped: false,
      createdAt: serverTimestamp(),
    });

    const nextIndex =
      room.currentTurnIndex + 1;

    const totalTurns =
      activeIds.length * ROUNDS_PER_GAME;

    if (nextIndex >= totalTurns) {
      tx.update(ref, {
        status: 'voting',
        turnEndsAt: null,
        currentTurnIndex: nextIndex,
      });
    } else {
      tx.update(ref, {
        currentTurnIndex: nextIndex,
        round: getRoundNumber(
          nextIndex,
          activeIds.length
        ),
        turnEndsAt: new Date(
          getTurnEndsAt()
        ),
      });
    }
  });

  return true;
}

/* =========================================================
   TIMEOUT
========================================================= */

export async function advanceExpiredTurn(roomId) {
  const normalizedRoom = roomId.trim().toUpperCase();

  await runTransaction(db, async (tx) => {
    const ref = roomRef(normalizedRoom);

    const roomSnap = await tx.get(ref);

    if (!roomSnap.exists()) {
      return;
    }

    const room = roomSnap.data();

    if (room.status !== 'playing') {
      return;
    }

    if (!room.turnEndsAt) {
      return;
    }

    const end =
      room.turnEndsAt.toDate
        ? room.turnEndsAt.toDate().getTime()
        : new Date(room.turnEndsAt).getTime();

    if (end > Date.now()) {
      return;
    }

    const activeIds = getActiveIds(room);

    if (!activeIds.length) {
      return;
    }

    const currentPlayer =
      activeIds[
        room.currentTurnIndex % activeIds.length
      ];

    const turnId = String(
      room.currentTurnIndex
    ).padStart(3, '0');

    const refTurn = doc(
      db,
      'rooms',
      normalizedRoom,
      'turns',
      turnId
    );

    const existingTurn = await tx.get(refTurn);

    if (!existingTurn.exists()) {
      tx.set(refTurn, {
        turnIndex: room.currentTurnIndex,
        round: room.round,
        playerId: currentPlayer,
        skipped: true,
        text: '',
        createdAt: serverTimestamp(),
      });
    }

    const nextIndex =
      room.currentTurnIndex + 1;

    const totalTurns =
      activeIds.length * ROUNDS_PER_GAME;

    if (nextIndex >= totalTurns) {
      tx.update(ref, {
        status: 'voting',
        turnEndsAt: null,
        currentTurnIndex: nextIndex,
      });
    } else {
      tx.update(ref, {
        currentTurnIndex: nextIndex,
        round: getRoundNumber(
          nextIndex,
          activeIds.length
        ),
        turnEndsAt: new Date(
          getTurnEndsAt()
        ),
      });
    }
  });

  return true;
}

/* =========================================================
   CAST VOTE
========================================================= */

export async function castVote(
  roomId,
  uid,
  suspectId
) {
  const normalizedRoom = roomId.trim().toUpperCase();

  await runTransaction(db, async (tx) => {
    const ref = roomRef(normalizedRoom);

    const roomSnap = await tx.get(ref);

    if (!roomSnap.exists()) {
      throw new Error('Room not found.');
    }

    const room = roomSnap.data();

    if (room.status !== 'voting') {
      throw new Error(
        'Voting is not active.'
      );
    }

    const activeIds = getActiveIds(room);

    if (!activeIds.includes(uid)) {
      throw new Error(
        'Eliminated players cannot vote.'
      );
    }

    if (!activeIds.includes(suspectId)) {
      throw new Error(
        'Invalid player.'
      );
    }

    if (suspectId === uid) {
      throw new Error(
        'You cannot vote for yourself.'
      );
    }

    const voteRef = doc(
      db,
      'rooms',
      normalizedRoom,
      'votes',
      uid
    );

    const existingVote = await tx.get(voteRef);

    if (existingVote.exists()) {
      throw new Error(
        'You already voted.'
      );
    }

    tx.set(voteRef, {
      voterId: uid,
      suspectId,
      createdAt: serverTimestamp(),
    });
  });

  /*
   * Resolution is intentionally separate.
   * The UI automatically calls resolveVote
   * when all players have voted.
   */

  return true;
}

/* =========================================================
   RESOLVE VOTE
========================================================= */

export async function resolveVote(
  roomId,
  uid
) {
  const normalizedRoom = roomId.trim().toUpperCase();

  await runTransaction(db, async (tx) => {
    const ref = roomRef(normalizedRoom);

    const roomSnap = await tx.get(ref);

    if (!roomSnap.exists()) {
      throw new Error('Room not found.');
    }

    const room = roomSnap.data();

    if (room.hostId !== uid) {
      throw new Error(
        'Only the host can resolve the vote.'
      );
    }

    if (room.status !== 'voting') {
      throw new Error(
        'Voting is not active.'
      );
    }

    const activeIds = getActiveIds(room);

    const votesSnap = await tx.get(
      voteCollection(normalizedRoom)
    );

    const votes = votesSnap.docs
      .map((docSnap) => docSnap.data())
      .filter((vote) =>
        activeIds.includes(vote.voterId)
      );

    if (votes.length < activeIds.length) {
      throw new Error(
        `Waiting for ${activeIds.length - votes.length} player(s) to vote.`
      );
    }

    const tally = {};

    for (const vote of votes) {
      tally[vote.suspectId] =
        (tally[vote.suspectId] || 0) + 1;
    }

    const highest =
      Math.max(...Object.values(tally), 0);

    const leaders = Object.keys(tally).filter(
      (id) => tally[id] === highest
    );

    /*
     * Tie = nobody gets ejected.
     */
    if (leaders.length !== 1) {
      const remaining = activeIds.length;

      if (remaining <= 3) {
        tx.update(ref, {
          status: 'revealed',
          gameWinner: 'impostor',
          impostorCaught: false,
          accusedId: null,
          voteTally: tally,
          revealedSecret: room.category
            ? room.secretWord || null
            : null,
          revealedAt: serverTimestamp(),
        });

        return;
      }

      await resetVotesInsideTransaction(
        tx,
        normalizedRoom
      );

      tx.update(ref, {
        status: 'playing',
        round: 1,
        currentTurnIndex: 0,
        turnEndsAt: new Date(
          getTurnEndsAt()
        ),
        voteTally: tally,
        accusedId: null,
      });

      return;
    }

    const accusedId = leaders[0];

    const impostorId = room.impostorId;

    /*
     * IMPOSTOR CAUGHT
     */
    if (accusedId === impostorId) {
      tx.update(ref, {
        status: 'revealed',

        gameWinner: 'crewmates',

        impostorCaught: true,

        accusedId,

        voteTally: tally,

        revealedSecret:
          await getSecretForReveal(
            tx,
            normalizedRoom
          ),

        revealedAt:
          serverTimestamp(),
      });

      return;
    }

    /*
     * WRONG PLAYER EJECTED
     */
    const newEliminated = [
      ...(room.eliminatedPlayers || []),
      accusedId,
    ];

    const remainingPlayers =
      activeIds.filter(
        (id) => id !== accusedId
      );

    /*
     * IMPOSTOR WINS WHEN 3 OR FEWER REMAIN
     */
    if (remainingPlayers.length <= 3) {
      tx.update(ref, {
        status: 'revealed',

        gameWinner: 'impostor',

        impostorCaught: false,

        accusedId,

        eliminatedPlayers:
          newEliminated,

        voteTally: tally,

        revealedSecret:
          await getSecretForReveal(
            tx,
            normalizedRoom
          ),

        revealedAt:
          serverTimestamp(),
      });

      return;
    }

    /*
     * MORE THAN 3:
     * EJECTED PLAYER BECOMES SPECTATOR
     * AND NEW TWO-ROUND CYCLE STARTS.
     */

    tx.update(
      playerRef(
        normalizedRoom,
        accusedId
      ),
      {
        isSpectator: true,
        eliminated: true,
      }
    );

    await resetVotesInsideTransaction(
      tx,
      normalizedRoom
    );

    /*
     * Start another two-round cycle.
     *
     * Same secret and same impostor.
     */
    tx.update(ref, {
      status: 'playing',

      eliminatedPlayers:
        newEliminated,

      currentTurnIndex: 0,

      round: 1,

      turnEndsAt: new Date(
        getTurnEndsAt()
      ),

      accusedId,

      voteTally: {},

      gameWinner: null,
    });
  });

  return true;
}

/* =========================================================
   DELETE OLD VOTES
========================================================= */

async function resetVotesInsideTransaction(
  tx,
  roomId
) {
  const votesSnap = await tx.get(
    voteCollection(roomId)
  );

  votesSnap.docs.forEach((vote) => {
    tx.delete(vote.ref);
  });
}

/* =========================================================
   SECRET FOR REVEAL
========================================================= */

async function getSecretForReveal(
  tx,
  roomId
) {
  const answerRef = doc(
    db,
    'rooms',
    roomId,
    'answer',
    'game'
  );

  const answerSnap = await tx.get(answerRef);

  if (answerSnap.exists()) {
    return answerSnap.data().secretWord || null;
  }

  /*
   * Prototype fallback:
   * secret isn't stored publicly.
   *
   * We reconstruct it from one normal player's
   * private state.
   */
  const playersSnap = await tx.get(
    collection(
      db,
      'rooms',
      roomId,
      'private'
    )
  );

  for (const player of playersSnap.docs) {
    const data = player.data();

    if (data.secretWord) {
      return data.secretWord;
    }
  }

  return null;
}

/* =========================================================
   PLAY AGAIN
========================================================= */

export async function playAgain(
  roomId,
  uid
) {
  const normalizedRoom = roomId.trim().toUpperCase();

  const roomSnap = await getRoom(normalizedRoom);

  if (!roomSnap) {
    throw new Error('Room not found.');
  }

  if (roomSnap.hostId !== uid) {
    throw new Error(
      'Only the host can start another game.'
    );
  }

  /*
   * Delete old turns/votes/private state
   * through batched writes.
   */

  const oldTurns = await getDocs(
    turnCollection(normalizedRoom)
  );

  const oldVotes = await getDocs(
    voteCollection(normalizedRoom)
  );

  const playersSnap = await getDocs(
    collection(
      db,
      'rooms',
      normalizedRoom,
      'players'
    )
  );

  /*
   * Re-use startGame logic after cleaning.
   */

  const { writeBatch } = await import(
    'firebase/firestore'
  );

  const batch = writeBatch(db);

  oldTurns.docs.forEach((item) =>
    batch.delete(item.ref)
  );

  oldVotes.docs.forEach((item) =>
    batch.delete(item.ref)
  );

  playersSnap.docs.forEach((player) => {
    batch.update(player.ref, {
      isSpectator: false,
      eliminated: false,
    });
  });

  batch.update(roomRef(normalizedRoom), {
    status: 'lobby',
    category: null,
    secretWord: null,

    currentTurnIndex: 0,
    round: 0,

    eliminatedPlayers: [],

    impostorId: null,
    accusedId: null,

    voteTally: {},

    gameWinner: null,
    impostorCaught: null,
    revealedSecret: null,

    turnEndsAt: null,
  });

  await batch.commit();

  await startGame(normalizedRoom, uid);
}

/* =========================================================
   ROOM HELPERS
========================================================= */

async function getRoom(roomId) {
  const snap = await getDocs(
    collection(db, 'rooms')
  );

  const found = snap.docs.find(
    (item) => item.id === roomId
  );

  return found
    ? found.data()
    : null;
}

/* =========================================================
   REAL-TIME SUBSCRIPTION
========================================================= */

export function subscribeRoom(
  roomId,
  uid,
  setState
) {
  const normalizedRoom =
    roomId.trim().toUpperCase();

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

  const unsubRoom = onSnapshot(
    roomRef(normalizedRoom),
    (snap) => {
      room = snap.exists()
        ? {
            id: snap.id,
            ...snap.data(),
          }
        : null;

      publish();
    }
  );

  const unsubPlayers = onSnapshot(
    collection(
      db,
      'rooms',
      normalizedRoom,
      'players'
    ),
    (snap) => {
      players = snap.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      publish();
    }
  );

  const unsubTurns = onSnapshot(
    turnCollection(normalizedRoom),
    (snap) => {
      turns = snap.docs
        .map((item) => ({
          id: item.id,
          ...item.data(),
        }))
        .sort(
          (a, b) =>
            (a.turnIndex || 0) -
            (b.turnIndex || 0)
        );

      publish();
    }
  );

  const unsubVotes = onSnapshot(
    voteCollection(normalizedRoom),
    (snap) => {
      votes = snap.docs.map((item) => ({
        id: item.id,
        ...item.data(),
      }));

      publish();
    }
  );

  const unsubPrivate = onSnapshot(
    privateRef(normalizedRoom, uid),
    (snap) => {
      privateState = snap.exists()
        ? snap.data()
        : null;

      publish();
    }
  );

  return () => {
    unsubRoom();
    unsubPlayers();
    unsubTurns();
    unsubVotes();
    unsubPrivate();
  };
}

