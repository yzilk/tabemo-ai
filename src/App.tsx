import { useState } from 'react';
import { useRecipe } from './hooks/useRecipe';
import { useAuth } from './hooks/useAuth';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { AuthModal } from './components/auth/AuthModal';
import { InputPanel } from './components/input/InputPanel';
import { ResultPanel } from './components/recipe/ResultPanel';
import { EmptyState, LoadingState, ErrorState } from './components/ui/States';
import type { Recipe } from './types';

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const { user, status: authStatus, signUp, confirm, signIn, signOut } = useAuth();

  const {
    state, setInput, generate, adjust, adjustByIngredients, adjustStepAction,
    deleteIngredient, replaceIngredient, suggestAlternatives,
    saveRecipe, unsaveRecipe, loadRecipe,
  } = useRecipe();

  const { input, recipe, status, error, stepAdjustments, savedRecipes, ingredientSuggestions, ingredientEdited } = state;
  const savedIds = savedRecipes.map((r) => r.id);

  const handleSelectRecipe = (selected: Recipe) => {
    loadRecipe(selected);
    setSidebarOpen(false);
  };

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
    <div className="min-h-screen bg-[#fdf8f3] text-[#2d2016]">
      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onSignIn={signIn}
          onSignUp={signUp}
          onConfirm={confirm}
        />
      )}
      <Sidebar
        isOpen={sidebarOpen}
        savedRecipes={savedRecipes}
        onClose={() => setSidebarOpen(false)}
        onSelectRecipe={handleSelectRecipe}
        onUnsaveRecipe={unsaveRecipe}
      />
      <Header
        savedCount={savedRecipes.length}
        user={user}
        onMenuOpen={() => setSidebarOpen(true)}
        onAuthOpen={() => setAuthOpen(true)}
        onSignOut={signOut}
      />
      <main className="flex flex-col md:grid md:grid-cols-[400px_1fr] min-h-[calc(100vh-60px)]">
        <InputPanel
          input={input}
          loading={status === 'loading'}
          onInputChange={setInput}
          onGenerate={generate}
        />
        <div className="flex flex-col">
          {renderResult()}
        </div>
      </main>
    </div>
  );
}