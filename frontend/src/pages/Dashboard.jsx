import { useState } from "react";
import DashboardNavbar from "../components/Dashboard/DashboardNavbar";
import WelcomeSection from "../components/Dashboard/WelcomeSection";
import StatsCards from "../components/Dashboard/StatsCards";
import RecentInterviews from "../components/Dashboard/RecentInterviews";

function Dashboard() {
    // Incrementing this key causes StatsCards to re-fetch after RecentInterviews
    // loads fresh data (e.g. after an interview completes).
    const [statsRefreshKey, setStatsRefreshKey] = useState(0);

    function handleHistoryLoaded() {
        setStatsRefreshKey((k) => k + 1);
    }

    return (
        <main className="min-h-screen bg-[#080b12] text-[#f5f7fa]">
            <DashboardNavbar />

            <div className="mx-auto w-full max-w-6xl px-4 py-5 sm:px-6">
                <WelcomeSection />

                <StatsCards refreshKey={statsRefreshKey} />
                <RecentInterviews onDataLoaded={handleHistoryLoaded} />
            </div>
        </main>
    );
}

export default Dashboard;