import React from "react";
import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/Navbar";
import AuthErrorBanner from "./components/AuthErrorBanner";
import HeroSection from "./components/HeroSection";
import StatsPage from "./components/StatsPage";
import RpGroupsSection from "./components/RpGroupsSection";
import Footer from "./components/Footer";
import StaffPage from "./components/StaffPage";
import StaffDocsPage from "./components/StaffDocsPage";
import SteamWorkshopGrid from "./components/SteamWorkshopGrid";
import LeaderboardPage from "./components/LeaderboardPage";
import PlayerCountChart from "./components/PlayerCountChart";
import ItemTable from "./components/ItemTable";
import PermissionGenerator from "./components/PermissionGenerator";
import SignGenerator from "./components/SignGenerator";
import DocViewer from './components/DocViewer';
import ModIdsDocPage from './components/ModIdsDocPage';
import PageTitleUpdater from './components/PageTitleUpdater';
import Gallery from './components/Gallery';
import RequireAuth from './components/RequireAuth';
import LoginRedirect from './components/LoginRedirect';
import Button from './components/Button';
import { DOCS } from './config/docsConfig';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Router>
          <PageTitleUpdater />
          <div className="min-h-screen bg-white dark:bg-[#09090b] text-gray-900 dark:text-[#fafafa] flex flex-col transition-colors duration-200">
            <Navbar />
            <AuthErrorBanner />
            <main className="flex-1">
            <Routes>
              <Route
                path="/"
                element={
                  <>
                    <HeroSection />
                    <StatsPage />
                    <RpGroupsSection />
                    <LeaderboardPage />
                    <PlayerCountChart />
                  </>
                }
              />
              {/*
              <Route path="/shop-old" element={<ShopPage />} />
              <Route path="/shop" element={<ShopPageV2 />} />
              <Route path="/store" element={<ShopPageV2 />} />
              */}
              <Route path="/economy" element={<ItemTable />} />
              <Route path="/login" element={<LoginRedirect />} />
              <Route path="/overview" element={<Navigate to="/dashboard/overview" replace />} />
              <Route path="/staff-docs" element={<Navigate to="/dashboard/staff-docs" replace />} />
              <Route path="/dashboard" element={<Navigate to="/dashboard/overview" replace />} />
              <Route path="/dashboard" element={<RequireAuth />}>
                <Route path="overview" element={<Navigate to="/dashboard/staff-docs/staff-guide" replace />} />
                <Route path="staff-docs" element={<Navigate to="/dashboard/staff-docs/staff-guide" replace />} />
                <Route path="staff-docs/:slug" element={<StaffDocsPage />} />
                <Route
                  path="*"
                  element={
                    <div className="text-center py-24 px-4">
                      <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 dark:text-[#fafafa] mb-4">
                        404 - Page Not Found
                      </h1>
                      <p className="text-gray-600 dark:text-[#a1a1aa] mb-8 max-w-md mx-auto">
                        The page you are looking for does not exist or has been moved.
                      </p>
                      <Button to="/dashboard/overview">
                        Return to Dashboard
                      </Button>
                    </div>
                  }
                />
              </Route>
              <Route path="/permission-generator" element={<PermissionGenerator />} />
              <Route path="/sign-generator" element={<SignGenerator />} />
              <Route
                path="/commands"
                element={
                  <DocViewer
                    title={DOCS.commands.title}
                    description={DOCS.commands.description}
                    docUrl={DOCS.commands.docUrl}
                    githubUrl={DOCS.commands.githubUrl}
                  />
                }
              />
              <Route
                path="/donation-info"
                element={
                  <DocViewer
                    title={DOCS.donationInfo.title}
                    description={DOCS.donationInfo.description}
                    docUrl={DOCS.donationInfo.docUrl}
                    githubUrl={DOCS.donationInfo.githubUrl}
                  />
                }
              />
              <Route path="/mods" element={<SteamWorkshopGrid />} />
              <Route path="/workshop" element={<Navigate to="/mods" replace />} />
              <Route path="/mod-ids/:modId" element={<ModIdsDocPage />} />
              <Route
                path="/server-rules"
                element={
                  <DocViewer
                    title={DOCS.serverRules.title}
                    description={DOCS.serverRules.description}
                    docUrl={DOCS.serverRules.docUrl}
                    githubUrl={DOCS.serverRules.githubUrl}
                  />
                }
              />
              <Route
                path="/discord-rules"
                element={
                  <DocViewer
                    title={DOCS.discordRules.title}
                    description={DOCS.discordRules.description}
                    docUrl={DOCS.discordRules.docUrl}
                    githubUrl={DOCS.discordRules.githubUrl}
                  />
                }
              />
              <Route
                path="/bypasses"
                element={
                  <DocViewer
                    title={DOCS.bypasses.title}
                    description={DOCS.bypasses.description}
                    docUrl={DOCS.bypasses.docUrl}
                    githubUrl={DOCS.bypasses.githubUrl}
                  />
                }
              />
              <Route path="/staff" element={<StaffPage />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route
                path="/economy-guide"
                element={
                  <DocViewer
                    title={DOCS.economyGuide.title}
                    description={DOCS.economyGuide.description}
                    docUrl={DOCS.economyGuide.docUrl}
                    githubUrl={DOCS.economyGuide.githubUrl}
                  />
                }
              />
              <Route
                path="/crypto-guide"
                element={
                  <DocViewer
                    title={DOCS.cryptoGuide.title}
                    description={DOCS.cryptoGuide.description}
                    docUrl={DOCS.cryptoGuide.docUrl}
                    githubUrl={DOCS.cryptoGuide.githubUrl}
                  />
                }
              />
              <Route
                path="/mod-ids-list"
                element={
                  <DocViewer
                    title={DOCS.modIdsList.title}
                    description={DOCS.modIdsList.description}
                    docUrl={DOCS.modIdsList.docUrl}
                    githubUrl={DOCS.modIdsList.githubUrl}
                  />
                }
              />
              <Route
                path="/unturned-ids"
                element={
                  <DocViewer
                    title={DOCS.unturnedIds.title}
                    description={DOCS.unturnedIds.description}
                    docUrl={DOCS.unturnedIds.docUrl}
                    githubUrl={DOCS.unturnedIds.githubUrl}
                  />
                }
              />
              <Route
                path="/black-market"
                element={
                  <DocViewer
                    title={DOCS.blackMarket.title}
                    description={DOCS.blackMarket.description}
                    docUrl={DOCS.blackMarket.docUrl}
                    githubUrl={DOCS.blackMarket.githubUrl}
                  />
                }
              />
              <Route
                path="/privacy-policy"
                element={
                  <DocViewer
                    title={DOCS.privacyPolicy.title}
                    description={DOCS.privacyPolicy.description}
                    docUrl={DOCS.privacyPolicy.docUrl}
                    githubUrl={DOCS.privacyPolicy.githubUrl}
                  />
                }
              />
              <Route
                path="/terms-of-service"
                element={
                  <DocViewer
                    title={DOCS.termsOfService.title}
                    description={DOCS.termsOfService.description}
                    docUrl={DOCS.termsOfService.docUrl}
                    githubUrl={DOCS.termsOfService.githubUrl}
                  />
                }
              />
              <Route
                path="*"
                element={
                  <div className="text-center py-24 px-4">
                    <h1 className="text-4xl sm:text-5xl font-extrabold text-gray-900 dark:text-[#fafafa] mb-4">
                      404 - Page Not Found
                    </h1>
                    <p className="text-gray-600 dark:text-[#a1a1aa] mb-8 max-w-md mx-auto">
                      The page you are looking for does not exist or has been moved.
                    </p>
                    <Button to="/">
                      Return Home
                    </Button>
                  </div>
                }
              />
            </Routes>
          </main>
          <Footer />
          </div>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
