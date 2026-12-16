import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { CardsPage } from './pages/CardsPage';
import { DeckPage } from './pages/DeckPage';
import { DecksPage } from './pages/DecksPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { QuizPage } from './pages/QuizPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudyPage } from './pages/StudyPage';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DecksPage />} />
        <Route path="decks/:deckId" element={<DeckPage />} />
        <Route path="decks/:deckId/study" element={<StudyPage />} />
        <Route path="decks/:deckId/quiz" element={<QuizPage />} />
        <Route path="cards" element={<CardsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
