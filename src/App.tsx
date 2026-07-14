import { useState } from 'react';
import { useRecipe } from './hooks/useRecipe';
import { useAuth } from './hooks/useAuth';
import { useWeeklyPlan } from './hooks/useWeeklyPlan';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { NavBar, type AppMode } from './components/layout/NavBar';
import { AuthModal } from './components/auth/AuthModal';
import { InputPanel } from './components/input/InputPanel';
import { ResultPanel } from './components/recipe/ResultPanel';
import { WeeklyInputPanel } from './components/weekly/WeeklyInputPanel';
import { WeeklyPlan } from './components/weekly/WeeklyPlan';
import { EmptyState, LoadingState, ErrorState } from './components/ui/States';
import type { Recipe } from './types';
import { PremiumModal } from './components/premium/PremiumModal';

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [appMode, setAppMode] = useState<AppMode>('recipe');

  const { user, status: authStatus, signUp, confirm, signIn, signOut } = useAuth();
  const { plans, loading: weeklyLoading, generated: weeklyGenerated, generate: generateWeekly, updateAte } = useWeeklyPlan();

  const {
    state, setInput, generate, adjust, adjustByIngredients, adjustStepAction,
    deleteIngredient, replaceIngredient, suggestAlternatives,
    saveRecipe, unsaveRecipe, loadRecipe,
  } = useRecipe(!!user);

  const { input, recipe, status, error, stepAdjustments, savedRecipes, ingredientSuggestions, ingredientEdited } = state;
  const savedIds = savedRecipes.map((r) => r.id);

  const handleSelectRecipe = (selected: Recipe) => {
    loadRecipe(selected);
    setSidebarOpen(false);
    setAppMode('recipe');
  };
  const [premiumOpen, setPremiumOpen] = useState(false);
  const renderResult = () => {
    if (status === 'loading' && !recipe) return <LoadingState />;
    if (status === 'error' && error) return <ErrorState message={error} onRetry={generate} />;
    if (recipe) {
      return (
        <ResultPanel
          recipe={recipe}
          loading={status === 'loading'}
          savedIds={savedIds}
          stepAdjustments={stepAdjustments}
          ingredientSuggestions={ingredientSuggestions}
          ingredientEdited={ingredientEdited}
          onAdjust={adjust}
          onSave={saveRecipe}
          onAdjustStep={adjustStepAction}
          onDeleteIngredient={deleteIngredient}
          onSuggestIngredient={suggestAlternatives}
          onReplaceIngredient={replaceIngredient}
          onApplyIngredients={adjustByIngredients}
        />
      );
    }
    return <EmptyState />;
  };

  if (authStatus === 'loading') {
    return (
      <div className="min-h-screen bg-[#fdf8f3] flex items-center justify-center">
        <div className="text-[#d4845a] text-[36px] animate-pulse">✦</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAF7] text-[#2d2016]">
      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onSignIn={signIn}
          onSignUp={signUp}
          onConfirm={confirm}
        />
      )}
      {premiumOpen && (
        <PremiumModal
          onClose={() => setPremiumOpen(false)}
          onUpgrade={() => {
            // TODO: Stripe連携
            setPremiumOpen(false);
          }}
        />
      )}
      <Sidebar
        isOpen={sidebarOpen}
        savedRecipes={savedRecipes}
        onClose={() => setSidebarOpen(false)}
        onSelectRecipe={handleSelectRecipe}
        onUnsaveRecipe={unsaveRecipe}
        onModeChange={setAppMode}
      />
      <Header
        savedCount={savedRecipes.length}
        user={user}
        onMenuOpen={() => setSidebarOpen(true)}
        onAuthOpen={() => setAuthOpen(true)}
        onSignOut={signOut}
        // onPremiumOpen={() => setPremiumOpen(true)} // ← 追加
      />

      <NavBar mode={appMode} onChange={setAppMode} />

      <main className="flex flex-col md:grid md:grid-cols-[400px_1fr] min-h-[calc(100vh-60px)]" style={{ background: '#FAFAF7' }}>
        {appMode === 'recipe' ? (
          <>
            <InputPanel
              input={input}
              loading={status === 'loading'}
              isLoggedIn={!!user}
              onInputChange={setInput}
              onGenerate={generate}
              onAuthOpen={() => setAuthOpen(true)}
            />
            <div className="flex flex-col">
              {renderResult()}
            </div>
          </>
        ) : (
          <>
            <WeeklyInputPanel
              loading={weeklyLoading}
              isLoggedIn={!!user}
              onGenerate={generateWeekly}
              onAuthOpen={() => setAuthOpen(true)}
            />
            <div className="flex flex-col overflow-y-auto">
              <WeeklyPlan
                plans={plans}
                loading={weeklyLoading}
                generated={weeklyGenerated}
                onUpdateAte={updateAte}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}