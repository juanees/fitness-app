import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppDataProvider } from "./context/AppDataContext";
import TrackerLayout from "./components/TrackerLayout";
import Dashboard from "./pages/Dashboard";
import NextWorkout from "./pages/NextWorkout";
import LogWeek from "./pages/LogWeek";
import BearGuide from "./pages/BearGuide";
import DailyWorkout from "./pages/DailyWorkout";
import WeekStats from "./pages/WeekStats";

function BearRoutes() {
  return (
    <AppDataProvider scope="bear">
      <TrackerLayout scope="bear" />
    </AppDataProvider>
  );
}

function GenericRoutes() {
  return (
    <AppDataProvider scope="generic">
      <TrackerLayout scope="generic" />
    </AppDataProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/bear" element={<BearRoutes />}>
          <Route index element={<Dashboard />} />
          <Route path="workout" element={<NextWorkout />} />
          <Route path="daily" element={<DailyWorkout />} />
          <Route path="week" element={<WeekStats />} />
          <Route path="log" element={<LogWeek />} />
          <Route path="guide" element={<BearGuide />} />
          <Route path="*" element={<Navigate to="/bear" replace />} />
        </Route>
        <Route path="/" element={<GenericRoutes />}>
          <Route index element={<Dashboard />} />
          <Route path="workout" element={<NextWorkout />} />
          <Route path="daily" element={<DailyWorkout />} />
          <Route path="week" element={<WeekStats />} />
          <Route path="log" element={<LogWeek />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
