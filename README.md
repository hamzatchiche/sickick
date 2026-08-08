#  Sickick

> A real-time, text-only party game designed for 5–20 players, built with React, Vite, and Firebase.

[![React](https://img.shields.io/badge/React-18-blue.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF.svg)](https://vitejs.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%26%20Functions-FFCA28.svg)](https://firebase.google.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

##  Game Overview

**Sickick** is a multiplayer social deduction party game where players try to uncover the hidden impostor through a series of subtle text hints. 

* **Real-time Sync:** Uses Firebase Firestore snapshot listeners for zero-latency gameplay states.
* **Server-Side Security:** Game logic, turn execution, and vote calculations are handled securely via Firebase Cloud Functions (Callable).
* **Role Privacy:** Private roles and secret terms are isolated per user to avoid data leakage to the client.

---

##  Prerequisites

Before running the project locally, ensure you have:
* **Node.js** (v18 or higher)
* **npm** or **pnpm**
* A **Firebase account** with a project set up.

---

##  Quick Start

### 1. Firebase Setup
1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Enable **Anonymous Authentication** in the Auth section.
3. Enable **Cloud Firestore** in test or production mode.
4. Upgrade your project to the **Blaze (Pay-as-you-go) Plan** (required for deploying Cloud Functions).

### 2. Project Installation
Clone the repository and install dependencies:

```bash
git clone https://github.com/hamzatchiche/sickick.git
cd sickick
npm install