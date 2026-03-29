import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppDataProvider } from "./context/AppDataContext";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import NextWorkout from "./pages/NextWorkout";
import LogWeek from "./pages/LogWeek";
import BearGuide from "./pages/BearGuide";
import DailyWorkout from "./pages/DailyWorkout";
import WeekStats from "./pages/WeekStats";

export default function App() {
  return (
    <BrowserRouter>
      <AppDataProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="workout" element={<NextWorkout />} />
            <Route path="daily" element={<DailyWorkout />} />
            <Route path="week" element={<WeekStats />} />
            <Route path="log" element={<LogWeek />} />
            <Route path="bear" element={<BearGuide />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </AppDataProvider>
    </BrowserRouter>
  );
}
