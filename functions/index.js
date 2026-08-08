import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue, Timestamp } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

initializeApp();
const db = getFirestore();
const TURN_MS = 25_000;
const callable = handler => onCall({ region: 'us-central1', cors: true }, handler);
const catalog = [

  // =========================
  // 🇲🇦 MOROCCAN FOOD
  // =========================

  { category: 'Moroccan Food', secretWord: 'Tajine Barkouk' },
  { category: 'Moroccan Food', secretWord: 'Tajine Poulet Citron' },
  { category: 'Moroccan Food', secretWord: 'Tajine Viande Pruneaux' },
  { category: 'Moroccan Food', secretWord: 'Couscous' },
  { category: 'Moroccan Food', secretWord: 'Couscous Tfaya' },
  { category: 'Moroccan Food', secretWord: 'Rfissa' },
  { category: 'Moroccan Food', secretWord: 'Harira' },
  { category: 'Moroccan Food', secretWord: 'Bissara' },
  { category: 'Moroccan Food', secretWord: 'Taktouka' },
  { category: 'Moroccan Food', secretWord: 'Zaalouk' },
  { category: 'Moroccan Food', secretWord: 'Pastilla' },
  { category: 'Moroccan Food', secretWord: 'Msemen' },
  { category: 'Moroccan Food', secretWord: 'Baghrir' },
  { category: 'Moroccan Food', secretWord: 'Harcha' },
  { category: 'Moroccan Food', secretWord: 'Maakouda' },
  { category: 'Moroccan Food', secretWord: 'Brochettes' },
  { category: 'Moroccan Food', secretWord: 'Seffa' },
  { category: 'Moroccan Food', secretWord: 'Tanjia' },
  { category: 'Moroccan Food', secretWord: 'Khobz' },
  { category: 'Moroccan Food', secretWord: 'Sellou' },


  // =========================
  //  PIZZA
  // =========================

  { category: 'Pizza Ingredients', secretWord: 'Tomato Sauce' },
  { category: 'Pizza Ingredients', secretWord: 'Mozzarella' },
  { category: 'Pizza Ingredients', secretWord: 'Pepperoni' },
  { category: 'Pizza Ingredients', secretWord: 'Olives' },
  { category: 'Pizza Ingredients', secretWord: 'Mushrooms' },
  { category: 'Pizza Ingredients', secretWord: 'Chicken' },
  { category: 'Pizza Ingredients', secretWord: 'Tuna' },
  { category: 'Pizza Ingredients', secretWord: 'Peppers' },
  { category: 'Pizza Ingredients', secretWord: 'Onions' },
  { category: 'Pizza Ingredients', secretWord: 'Pineapple' },
  { category: 'Pizza Ingredients', secretWord: 'Ground Beef' },
  { category: 'Pizza Ingredients', secretWord: 'Four Cheese' },
  { category: 'Pizza Ingredients', secretWord: 'Margherita' },
  { category: 'Pizza Ingredients', secretWord: 'BBQ Chicken' },
  { category: 'Pizza Ingredients', secretWord: 'Seafood' },


  // =========================
  //  FAST FOOD
  // =========================

  { category: 'Fast Food', secretWord: 'Chicken Nuggets' },
  { category: 'Fast Food', secretWord: 'Cheeseburger' },
  { category: 'Fast Food', secretWord: 'Big Mac' },
  { category: 'Fast Food', secretWord: 'French Fries' },
  { category: 'Fast Food', secretWord: 'Chicken Wings' },
  { category: 'Fast Food', secretWord: 'Hot Dog' },
  { category: 'Fast Food', secretWord: 'Tacos' },
  { category: 'Fast Food', secretWord: 'Shawarma' },
  { category: 'Fast Food', secretWord: 'Panini' },
  { category: 'Fast Food', secretWord: 'Wrap' },
  { category: 'Fast Food', secretWord: 'Cheese Burger' },
  { category: 'Fast Food', secretWord: 'Onion Rings' },
  { category: 'Fast Food', secretWord: 'Fish Burger' },
  { category: 'Fast Food', secretWord: 'Double Burger' },


  // =========================
  //  MOROCCAN PLACES
  // =========================

  { category: 'Moroccan Places', secretWord: 'Marrakech' },
  { category: 'Moroccan Places', secretWord: 'Casablanca' },
  { category: 'Moroccan Places', secretWord: 'Rabat' },
  { category: 'Moroccan Places', secretWord: 'Fes' },
  { category: 'Moroccan Places', secretWord: 'Meknes' },
  { category: 'Moroccan Places', secretWord: 'Tangier' },
  { category: 'Moroccan Places', secretWord: 'Agadir' },
  { category: 'Moroccan Places', secretWord: 'Chefchaouen' },
  { category: 'Moroccan Places', secretWord: 'Essaouira' },
  { category: 'Moroccan Places', secretWord: 'Ouarzazate' },
  { category: 'Moroccan Places', secretWord: 'Ifrane' },
  { category: 'Moroccan Places', secretWord: 'Dakhla' },
  { category: 'Moroccan Places', secretWord: 'Merzouga' },
  { category: 'Moroccan Places', secretWord: 'Ait Ben Haddou' },


  // =========================
  //  MOROCCAN STREETS / TRANSPORT
  // =========================

  { category: 'Moroccan Transport', secretWord: 'Petit Taxi' },
  { category: 'Moroccan Transport', secretWord: 'Grand Taxi' },
  { category: 'Moroccan Transport', secretWord: 'Tramway' },
  { category: 'Moroccan Transport', secretWord: 'Al Boraq' },
  { category: 'Moroccan Transport', secretWord: 'CTM Bus' },
  { category: 'Moroccan Transport', secretWord: 'Red Taxi' },
  { category: 'Moroccan Transport', secretWord: 'Train' },
  { category: 'Moroccan Transport', secretWord: 'Moped' },
  { category: 'Moroccan Transport', secretWord: 'Scooter' },
  { category: 'Moroccan Transport', secretWord: 'Bicycle' },




  // =========================
  //  FOOTBALL
  // =========================

  { category: 'Football', secretWord: 'Penalty' },
  { category: 'Football', secretWord: 'Free Kick' },
  { category: 'Football', secretWord: 'Goalkeeper' },
  { category: 'Football', secretWord: 'Red Card' },
  { category: 'Football', secretWord: 'Yellow Card' },
  { category: 'Football', secretWord: 'Offside' },
  { category: 'Football', secretWord: 'Corner Kick' },
  { category: 'Football', secretWord: 'World Cup' },
  { category: 'Football', secretWord: 'Champions League' },
  { category: 'Football', secretWord: 'Stadium' },
  { category: 'Football', secretWord: 'Ultras' },
  { category: 'Football', secretWord: 'VAR' },


  // =========================
  //  GAMING
  // =========================

  { category: 'Gaming', secretWord: 'PlayStation' },
  { category: 'Gaming', secretWord: 'Xbox' },
  { category: 'Gaming', secretWord: 'Minecraft' },
  { category: 'Gaming', secretWord: 'Fortnite' },
  { category: 'Gaming', secretWord: 'FIFA' },
  { category: 'Gaming', secretWord: 'GTA' },
  { category: 'Gaming', secretWord: 'Call of Duty' },
  { category: 'Gaming', secretWord: 'Controller' },
  { category: 'Gaming', secretWord: 'Headset' },
  { category: 'Gaming', secretWord: 'Gaming PC' },
  { category: 'Gaming', secretWord: 'Battle Royale' },
  { category: 'Gaming', secretWord: 'Boss Fight' },


  // =========================
  //  TECHNOLOGY
  // =========================

  { category: 'Technology', secretWord: 'Smartphone' },
  { category: 'Technology', secretWord: 'Laptop' },
  { category: 'Technology', secretWord: 'WiFi' },
  { category: 'Technology', secretWord: 'Bluetooth' },
  { category: 'Technology', secretWord: 'Instagram' },
  { category: 'Technology', secretWord: 'TikTok' },
  { category: 'Technology', secretWord: 'YouTube' },
  { category: 'Technology', secretWord: 'AI' },
  { category: 'Technology', secretWord: 'Robot' },
  { category: 'Technology', secretWord: 'Password' },
  { category: 'Technology', secretWord: 'Keyboard' },
  { category: 'Technology', secretWord: 'Mouse' },


  // =========================
  //  SUMMER
  // =========================

  { category: 'Summer', secretWord: 'Beach' },
  { category: 'Summer', secretWord: 'Swimming Pool' },
  { category: 'Summer', secretWord: 'Ice Cream' },
  { category: 'Summer', secretWord: 'Sunglasses' },
  { category: 'Summer', secretWord: 'Sunblock' },
  { category: 'Summer', secretWord: 'Flip Flops' },
  { category: 'Summer', secretWord: 'Surfboard' },
  { category: 'Summer', secretWord: 'Watermelon' },
  { category: 'Summer', secretWord: 'Sunset' },
  { category: 'Summer', secretWord: 'Holiday' },


  // =========================
  //  MOVIES
  // =========================

  { category: 'Movies', secretWord: 'Titanic' },
  { category: 'Movies', secretWord: 'Avatar' },
  { category: 'Movies', secretWord: 'Batman' },
  { category: 'Movies', secretWord: 'Spider-Man' },
  { category: 'Movies', secretWord: 'Superman' },
  { category: 'Movies', secretWord: 'Harry Potter' },
  { category: 'Movies', secretWord: 'The Godfather' },
  { category: 'Movies', secretWord: 'Home Alone' },
  { category: 'Movies', secretWord: 'Toy Story' },
  { category: 'Movies', secretWord: 'The Lion King' },


  // =========================
  //  DRINKS
  // =========================

  { category: 'Drinks', secretWord: 'Moroccan Tea' },
  { category: 'Drinks', secretWord: 'Coffee' },
  { category: 'Drinks', secretWord: 'Orange Juice' },
  { category: 'Drinks', secretWord: 'Milkshake' },
  { category: 'Drinks', secretWord: 'Lemonade' },
  { category: 'Drinks', secretWord: 'Smoothie' },
  { category: 'Drinks', secretWord: 'Hot Chocolate' },
  { category: 'Drinks', secretWord: 'Mint Tea' },


  // =========================
  //  DESSERTS
  // =========================

  { category: 'Desserts', secretWord: 'Cheesecake' },
  { category: 'Desserts', secretWord: 'Chocolate Cake' },
  { category: 'Desserts', secretWord: 'Tiramisu' },
  { category: 'Desserts', secretWord: 'Brownie' },
  { category: 'Desserts', secretWord: 'Donut' },
  { category: 'Desserts', secretWord: 'Croissant' },
  { category: 'Desserts', secretWord: 'Pancakes' },
  { category: 'Desserts', secretWord: 'Waffles' },
  { category: 'Desserts', secretWord: 'Baklava' },
  { category: 'Desserts', secretWord: 'Ice Cream' },


  // =========================
  // ANIMALS
  // =========================

  { category: 'Animals', secretWord: 'Lion' },
  { category: 'Animals', secretWord: 'Tiger' },
  { category: 'Animals', secretWord: 'Elephant' },
  { category: 'Animals', secretWord: 'Cat' },
  { category: 'Animals', secretWord: 'Dog' },
  { category: 'Animals', secretWord: 'Horse' },
  { category: 'Animals', secretWord: 'Camel' },
  { category: 'Animals', secretWord: 'Monkey' },
  { category: 'Animals', secretWord: 'Shark' },
  { category: 'Animals', secretWord: 'Dolphin' },


  

  { category: 'School', secretWord: 'Exam' },
  { category: 'School', secretWord: 'Professor' },
  { category: 'School', secretWord: 'Homework' },
  { category: 'School', secretWord: 'Diploma' },
  { category: 'School', secretWord: 'Library' },
  { category: 'School', secretWord: 'Classroom' },
  { category: 'School', secretWord: 'Student' },
  { category: 'School', secretWord: 'Backpack' },
  { category: 'School', secretWord: 'Calculator' },
  { category: 'School', secretWord: 'Graduation' },


  // =========================
  // 💼 WORK
  // =========================

  { category: 'Work', secretWord: 'Office' },
  { category: 'Work', secretWord: 'Meeting' },
  { category: 'Work', secretWord: 'Laptop' },
  { category: 'Work', secretWord: 'Manager' },
  { category: 'Work', secretWord: 'Deadline' },
  { category: 'Work', secretWord: 'Salary' },
  { category: 'Work', secretWord: 'Email' },
  { category: 'Work', secretWord: 'Interview' },
  { category: 'Work', secretWord: 'Coffee Break' },
  { category: 'Work', secretWord: 'Promotion' },

];
const requireUser = req => { if (!req.auth) throw new HttpsError('unauthenticated', 'Sign in first.'); return req.auth.uid; };
const ref = id => db.collection('rooms').doc(String(id || '').toUpperCase());
const shuffle = values => [...values].sort(() => Math.random() - .5);
const nextTurn = (room, now) => {
  const next = room.currentTurnIndex + 1;
  const maxTurns = room.playerOrder.length * 2;
  return next >= maxTurns ? { status: 'voting' } : { currentTurnIndex: next, round: Math.floor(next / room.playerOrder.length) + 1, turnEndsAt: Timestamp.fromMillis(now + TURN_MS) };
};

export const startGame = callable(async (req) => {
    const uid = requireUser(req);
    const roomRef = ref(req.data.roomId);

    await db.runTransaction(async (tx) => {
      const roomSnap = await tx.get(roomRef);

      if (!roomSnap.exists) {
        throw new HttpsError('not-found', 'Room not found.');
      }

      const room = roomSnap.data();

      if (room.hostId !== uid) {
        throw new HttpsError(
          'permission-denied',
          'Only the host can start.'
        );
      }

      if (room.status !== 'lobby') {
        throw new HttpsError(
          'failed-precondition',
          'Game already started.'
        );
      }

      const playerSnaps = await tx.get(
        roomRef.collection('players')
      );

      if (playerSnaps.size < 5 || playerSnaps.size > 20) {
        throw new HttpsError(
          'failed-precondition',
          'A room needs 5–20 players.'
        );
      }

      const order = shuffle(
        playerSnaps.docs.map((player) => player.id)
      );

      const impostorId =
        order[Math.floor(Math.random() * order.length)];

      const choice =
        catalog[Math.floor(Math.random() * catalog.length)];

      const endsAt = Date.now() + TURN_MS;

      tx.update(roomRef, {
        status: 'playing',
        category: choice.category,
        playerOrder: order,
        currentTurnIndex: 0,
        round: 1,
        turnEndsAt: Timestamp.fromMillis(endsAt),
        playerCount: order.length,
        startedAt: FieldValue.serverTimestamp(),
      });

      for (const player of order) {
        tx.set(
          roomRef.collection('private').doc(player),
          {
            role:
              player === impostorId
                ? 'impostor'
                : 'normal',

            ...(player === impostorId
              ? {}
              : {
                  secretWord: choice.secretWord,
                }),
          }
        );
      }

      tx.set(
        roomRef.collection('server').doc('answer'),
        {
          secretWord: choice.secretWord,
          impostorId,
        }
      );
    });

    return { ok: true };
});

export const submitWord = callable(async req => {
  const uid = requireUser(req), text = String(req.data.text || '').trim().replace(/\s+/g, ' '), roomRef = ref(req.data.roomId);
  if (!text || text.length > 48 || text.split(' ').length > 5) throw new HttpsError('invalid-argument', 'Submit 1–5 words (48 characters max).');
  await db.runTransaction(async tx => {
    const snap = await tx.get(roomRef); if (!snap.exists) throw new HttpsError('not-found', 'Room not found.'); const room = snap.data();
    if (room.status !== 'playing') throw new HttpsError('failed-precondition', 'The game is not accepting hints.');
    if (room.playerOrder[room.currentTurnIndex % room.playerOrder.length] !== uid) throw new HttpsError('permission-denied', 'It is not your turn.');
    if (room.turnEndsAt.toMillis() <= Date.now()) throw new HttpsError('deadline-exceeded', 'This turn has ended.');
    const id = String(room.currentTurnIndex).padStart(3, '0');
    if ((await tx.get(roomRef.collection('turns').doc(id))).exists) throw new HttpsError('already-exists', 'Hint already submitted.');
    tx.set(roomRef.collection('turns').doc(id), { turnIndex: room.currentTurnIndex, round: room.round, playerId: uid, text, createdAt: FieldValue.serverTimestamp() });
    tx.update(roomRef, nextTurn(room, Date.now()));
  });
  return { ok: true };
});

export const advanceExpiredTurn = callable(async req => {
  requireUser(req); const roomRef = ref(req.data.roomId);
  await db.runTransaction(async tx => {
    const snap = await tx.get(roomRef); if (!snap.exists) throw new HttpsError('not-found', 'Room not found.'); const room = snap.data();
    if (room.status !== 'playing' || room.turnEndsAt.toMillis() > Date.now()) return;
    const id = String(room.currentTurnIndex).padStart(3, '0');
    if (!(await tx.get(roomRef.collection('turns').doc(id))).exists) tx.set(roomRef.collection('turns').doc(id), { turnIndex: room.currentTurnIndex, round: room.round, playerId: room.playerOrder[room.currentTurnIndex % room.playerOrder.length], skipped: true, createdAt: FieldValue.serverTimestamp() });
    tx.update(roomRef, nextTurn(room, Date.now()));
  });
  return { ok: true };
});

export const castVote = callable(async req => {
  const uid = requireUser(req), suspectId = String(req.data.suspectId || ''), roomRef = ref(req.data.roomId);
  await db.runTransaction(async tx => {
    const snap = await tx.get(roomRef); if (!snap.exists) throw new HttpsError('not-found', 'Room not found.'); const room = snap.data();
    if (room.status !== 'voting' || !room.playerOrder.includes(suspectId) || suspectId === uid) throw new HttpsError('failed-precondition', 'Invalid vote.');
    tx.set(roomRef.collection('votes').doc(uid), { suspectId, castAt: FieldValue.serverTimestamp() });
  });
  return { ok: true };
});

export const revealGame = callable(async req => {
  const uid = requireUser(req), roomRef = ref(req.data.roomId);
  await db.runTransaction(async tx => {
    const roomSnap = await tx.get(roomRef); if (!roomSnap.exists) throw new HttpsError('not-found', 'Room not found.'); const room = roomSnap.data();
    if (room.hostId !== uid || room.status !== 'voting') throw new HttpsError('permission-denied', 'Only the host can reveal after voting.');
    const answerSnap = await tx.get(roomRef.collection('server').doc('answer')); const answer = answerSnap.data();
    const votes = await tx.get(roomRef.collection('votes')); const tally = {};
    votes.forEach(v => { const id = v.data().suspectId; tally[id] = (tally[id] || 0) + 1; });
    const accusedId = Object.keys(tally).sort((a,b) => tally[b] - tally[a])[0] || null;
    tx.update(roomRef, { status: 'revealed', revealedSecret: answer.secretWord, impostorId: answer.impostorId, accusedId, impostorCaught: accusedId === answer.impostorId, voteTally: tally, revealedAt: FieldValue.serverTimestamp() });
  });
  return { ok: true };
});
