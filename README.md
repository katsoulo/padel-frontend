# Padel & 5x5 Booking Platform – Frontend

Web εφαρμογή (PWA) για κράτηση γηπέδων padel και 5x5, αναζήτηση αντιπάλων, πρωταθλήματα και κατάταξη παικτών.

**Live demo:** https://padel-frontend-nine.vercel.app
**Backend:** https://github.com/katsoulo/padel-booking-app

## Features

- Σύνδεση και εγγραφή, με **προστατευμένες διαδρομές ανά ρόλο** (παίκτης / ιδιοκτήτης γηπέδου)
- Κράτηση γηπέδων με timeline ημέρας και επιλογή ώρας
- Ανοιχτοί αγώνες: δημιουργία αιτήματος, συμμετοχή και προτάσεις αγώνων
- Πίνακας ιδιοκτήτη: κρατήσεις των γηπέδων του, μπλοκάρισμα ωρών, πρωταθλήματα
- Πρωταθλήματα με ομάδες, αγώνες, βαθμολογία και σκόρερ
- Ειδοποιήσεις και επιβεβαίωση παρουσίας
- Προφίλ παίκτη, στατιστικά και leaderboard (Elo)
- **Progressive Web App**: εγκαθίσταται σε κινητό

## Tech stack

React 19 · Vite · Tailwind CSS 4 · React Router 7 · Axios · vite-plugin-pwa · lucide-react

Περίπου 18.000 γραμμές κώδικα: 17 σελίδες και 40+ components.

## Εγκατάσταση

Απαιτείται Node.js 20+ και το [backend](https://github.com/katsoulo/padel-booking-app) να τρέχει.

```bash
git clone https://github.com/katsoulo/padel-frontend.git
cd padel-frontend
npm install
npm run dev
```

Η εφαρμογή ανοίγει στο `http://localhost:5173`.

### Ρύθμιση API

Από προεπιλογή το frontend μιλάει στο `http://<hostname>:3000`. Για άλλο backend φτιάξε αρχείο `.env`:

```env
VITE_API_URL=https://το-backend-σου.example.com
```

### Άλλες εντολές

```bash
npm run build     # production build
npm run preview   # τοπική προεπισκόπηση του build
npm run lint      # ESLint
```

## Αρχιτεκτονική

```
src/pages/        Σελίδες (Dashboard, Bookings, Leagues, Profile, ...)
src/components/   Επαναχρησιμοποιήσιμα components και modals
src/api/client.js Κεντρικός Axios client (JWT interceptor, global loading state)
src/context/      Loading context
src/utils/        Βοηθητικές συναρτήσεις (ώρες, κρατήσεις, ειδοποιήσεις)
```

## Screenshots
<img width="1920" height="1031" alt="image" src="https://github.com/user-attachments/assets/0b734ece-cf0b-4f6c-bb59-825b9fb5d47b" />

<img width="1916" height="956" alt="image" src="https://github.com/user-attachments/assets/b280b96c-85bf-40dc-b9b5-d5b370edbd87" />

<img width="1910" height="954" alt="image" src="https://github.com/user-attachments/assets/0b6bee43-e011-4a7c-88af-38c8f46916bf" />

<img width="1920" height="1036" alt="image" src="https://github.com/user-attachments/assets/74a7484a-10fe-4c56-9d0e-bab599fb6307" />


