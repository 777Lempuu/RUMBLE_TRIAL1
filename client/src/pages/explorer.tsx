import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Clock, ChefHat, AlertTriangle } from 'lucide-react';
import { calculateScore, getSubstitutions } from '@/lib/calculateRisk';
import type { Recipe } from '@shared/types';
import { Pie, Bar } from 'react-chartjs-2';

export default function Explorer() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('spoonacular_api_key') || '');
  const [diet, setDiet] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [maxReadyTime, setMaxReadyTime] = useState(30);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [servingSize, setServingSize] = useState(1);
  const [excludeUnknowns, setExcludeUnknowns] = useState(false);

  const saveApiKey = (key: string) => {
    setApiKey(key);
    localStorage.setItem('spoonacular_api_key', key);
  };

  const searchRecipes = async () => {
    if (!apiKey.trim()) {
      setError('Please enter your Spoonacular API key');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        apiKey: apiKey.trim(),
        number: '15',
        addRecipeInformation: 'true',
        addRecipeNutrition: 'false',
        maxReadyTime: maxReadyTime.toString(),
      });

      if (diet) params.append('diet', diet);
      if (cuisine) params.append('cuisine', cuisine);

      const response = await fetch(
        `https://api.spoonacular.com/recipes/complexSearch?${params.toString()}`
      );

      if (!response.ok) {
        throw new Error('API key invalid or request failed');
      }

      const data = await response.json();
      
      const recipesWithDetails = await Promise.all(
        data.results.map(async (recipe: any) => {
          try {
            const detailResponse = await fetch(
              `https://api.spoonacular.com/recipes/${recipe.id}/information?includeNutrition=true&apiKey=${apiKey.trim()}`
            );
            const detailData = await detailResponse.json();
            return { ...recipe, extendedIngredients: detailData.extendedIngredients || [] };
          } catch {
            return recipe;
          }
        })
      );

      const recipesWithRisk = recipesWithDetails.map((recipe: any) => {
        const ingredients = (recipe.extendedIngredients || [])
          .slice(0, 5)
          .map((ing: any) => {
            const metricData = ing.measures?.metric;
            let baseAmount: number | null = null;
            
            if (metricData && (metricData.unitShort === 'g' || metricData.unitLong === 'grams')) {
              baseAmount = metricData.amount;
            }
            
            if (baseAmount === null) {
              baseAmount = 100;
            }
            
            const scaledAmount = Math.min(500, Math.max(1, baseAmount * servingSize));
            
            return {
              name: ing.name || ing.original || '',
              amount: scaledAmount,
            };
          });

        const riskResult = calculateScore(ingredients);
        
        return {
          ...recipe,
          aggregateRisk: riskResult.rawScore,
          riskAnalysis: riskResult,
        };
      });

      const filteredRecipes = recipesWithRisk.filter((r: Recipe) => {
        const passesRiskFilter = r.aggregateRisk !== undefined && r.aggregateRisk < 50;
        const passesUnknownFilter = !excludeUnknowns || !r.riskAnalysis?.hasUnknownIngredients;
        return passesRiskFilter && passesUnknownFilter;
      });

      setRecipes(filteredRecipes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch recipes');
    } finally {
      setLoading(false);
    }
  };

  const getRiskDistribution = () => {
    const low = recipes.filter(r => r.aggregateRisk! < 30).length;
    const medium = recipes.filter(r => r.aggregateRisk! >= 30 && r.aggregateRisk! < 70).length;
    const high = recipes.filter(r => r.aggregateRisk! >= 70).length;

    return {
      labels: ['Low Risk', 'Medium Risk', 'High Risk'],
      datasets: [{
        data: [low, medium, high],
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(251, 191, 36, 0.8)',
          'rgba(239, 68, 68, 0.8)',
        ],
      }],
    };
  };

  const getRecipeChart = (recipe: Recipe) => {
    if (!recipe.extendedIngredients || !recipe.riskAnalysis) return null;

    return {
      labels: recipe.riskAnalysis.chartData.map(d => d.name.substring(0, 15)),
      datasets: [{
        label: 'Risk',
        data: recipe.riskAnalysis.chartData.map(d => d.risk),
        backgroundColor: 'rgba(239, 68, 68, 0.6)',
      }],
    };
  };

  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <div className="mb-8 text-center">
        <h1 className="text-4xl font-bold mb-2" data-testid="text-explorer-title">Recipe Explorer</h1>
        <p className="text-muted-foreground" data-testid="text-explorer-subtitle">Discover low-risk recipes for GI harmony</p>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle data-testid="text-filter-title">Search Filters</CardTitle>
          <CardDescription>Find recipes that match your dietary needs</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Spoonacular API Key</label>
            <Input
              type="password"
              placeholder="Enter your API key..."
              value={apiKey}
              onChange={(e) => saveApiKey(e.target.value)}
              data-testid="input-api-key"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Get your free key at{' '}
              <a href="https://spoonacular.com/food-api" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                spoonacular.com/food-api
              </a>
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Diet</label>
              <Select value={diet} onValueChange={setDiet}>
                <SelectTrigger data-testid="select-diet">
                  <SelectValue placeholder="Any diet" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Any diet</SelectItem>
                  <SelectItem value="vegan">Vegan</SelectItem>
                  <SelectItem value="vegetarian">Vegetarian</SelectItem>
                  <SelectItem value="gluten free">Gluten Free</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Cuisine</label>
              <Select value={cuisine} onValueChange={setCuisine}>
                <SelectTrigger data-testid="select-cuisine">
                  <SelectValue placeholder="Any cuisine" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Any cuisine</SelectItem>
                  <SelectItem value="italian">Italian</SelectItem>
                  <SelectItem value="asian">Asian</SelectItem>
                  <SelectItem value="mexican">Mexican</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Max Ready Time (min)</label>
              <Input
                type="number"
                value={maxReadyTime}
                onChange={(e) => setMaxReadyTime(parseInt(e.target.value) || 30)}
                min={5}
                max={180}
                data-testid="input-max-time"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Serving Size Multiplier</label>
              <Select value={servingSize.toString()} onValueChange={(v) => setServingSize(parseFloat(v))}>
                <SelectTrigger data-testid="select-serving-size">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1x (100g per ingredient)</SelectItem>
                  <SelectItem value="1.5">1.5x (150g per ingredient)</SelectItem>
                  <SelectItem value="2">2x (200g per ingredient)</SelectItem>
                  <SelectItem value="3">3x (300g per ingredient)</SelectItem>
                  <SelectItem value="5">5x (500g per ingredient)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Scales ingredient amounts from Spoonacular nutrition data (base amounts × multiplier).
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 flex items-center gap-2">
                Unknown Ingredients
                {recipes.length > 0 && recipes.some(r => r.riskAnalysis?.hasUnknownIngredients) && (
                  <Badge variant="secondary" className="text-xs">
                    {recipes.filter(r => r.riskAnalysis?.hasUnknownIngredients).length} recipes
                  </Badge>
                )}
              </label>
              <div className="flex items-center gap-2 h-9">
                <input
                  type="checkbox"
                  id="exclude-unknowns"
                  checked={excludeUnknowns}
                  onChange={(e) => setExcludeUnknowns(e.target.checked)}
                  className="w-4 h-4"
                  data-testid="checkbox-exclude-unknowns"
                />
                <label htmlFor="exclude-unknowns" className="text-sm cursor-pointer">
                  Hide recipes with unknown ingredients
                </label>
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                {excludeUnknowns ? 'Only showing recipes with all known ingredients' : (
                  <>
                    Showing all recipes (unknowns marked with <AlertTriangle className="w-3 h-3 inline" />)
                  </>
                )}
              </p>
            </div>
          </div>

          <Button onClick={searchRecipes} className="w-full" disabled={loading} data-testid="button-search-recipes">
            <Search className="w-4 h-4 mr-2" />
            {loading ? 'Searching...' : 'Search Recipes'}
          </Button>

          {error && (
            <p className="text-destructive text-sm" data-testid="text-error">{error}</p>
          )}
        </CardContent>
      </Card>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-48 w-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-4 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && recipes.length > 0 && (
        <>
          {recipes.some(r => r.riskAnalysis?.hasUnknownIngredients) && !excludeUnknowns && (
            <div className="mb-4 p-4 bg-accent/20 border border-accent rounded-md flex gap-3 items-start">
              <AlertTriangle className="w-6 h-6 text-accent-foreground shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-medium text-accent-foreground mb-1">Some Recipes Contain Unknown Ingredients</p>
                <p className="text-sm text-muted-foreground">
                  {recipes.filter(r => r.riskAnalysis?.hasUnknownIngredients).length} of {recipes.length} recipes 
                  contain ingredients not in our database. Their risk scores reflect only known ingredients and may be incomplete.
                  Look for the <AlertTriangle className="w-3 h-3 inline mx-1" /> icon on recipe cards for details.
                </p>
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
            {recipes.map((recipe) => (
              <Card key={recipe.id} className="flex flex-col" data-testid={`card-recipe-${recipe.id}`}>
                <CardHeader className="p-0">
                  {recipe.image && (
                    <img
                      src={recipe.image}
                      alt={recipe.title}
                      className="w-full h-48 object-cover rounded-t-md"
                    />
                  )}
                </CardHeader>
                <CardContent className="flex-1 p-4">
                  <h3 className="font-semibold mb-2 line-clamp-2" data-testid={`text-recipe-title-${recipe.id}`}>{recipe.title}</h3>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{recipe.readyInMinutes} min</span>
                    </div>
                    <Badge variant={recipe.aggregateRisk! < 30 ? 'default' : recipe.aggregateRisk! < 70 ? 'secondary' : 'destructive'}>
                      Risk: {recipe.riskAnalysis!.score}
                      {recipe.riskAnalysis!.rawScore > 100 && (
                        <span className="ml-1 text-xs opacity-75">(actual: {recipe.aggregateRisk})</span>
                      )}
                    </Badge>
                  </div>
                  {recipe.riskAnalysis?.hasUnknownIngredients && (
                    <div className="mb-3 p-2 bg-accent/20 border border-accent rounded-md flex gap-2 items-start">
                      <AlertTriangle className="w-4 h-4 text-accent-foreground shrink-0 mt-0.5" />
                      <p className="text-xs text-accent-foreground">
                        {recipe.riskAnalysis.unknownIngredients!.length} ingredient(s) not in database
                      </p>
                    </div>
                  )}
                  {recipe.riskAnalysis && recipe.riskAnalysis.breakdown.length > 0 && (
                    <div className="mb-3">
                      <div className="text-xs font-medium text-muted-foreground mb-1">Top Risk Contributors:</div>
                      <div className="space-y-1">
                        {recipe.riskAnalysis.breakdown
                          .filter(item => item.risk !== undefined && item.risk >= 1)
                          .slice(0, 3)
                          .map((item, i) => (
                            <div key={i} className="flex items-center gap-2 text-xs">
                              <Badge 
                                variant={item.risk! >= 2 ? 'destructive' : 'secondary'}
                                className="shrink-0"
                              >
                                {item.risk! >= 2 ? 'High' : 'Med'}
                              </Badge>
                              <span className="truncate">{item.name}</span>
                            </div>
                          ))}
                        {recipe.riskAnalysis.breakdown.filter(item => item.risk !== undefined && item.risk >= 1).length === 0 && (
                          <div className="text-xs text-muted-foreground italic">All low-risk ingredients</div>
                        )}
                      </div>
                    </div>
                  )}
                  {getRecipeChart(recipe) && getRecipeChart(recipe)!.datasets[0].data.length > 0 && (
                    <div className="h-24 mt-2">
                      <Bar
                        data={getRecipeChart(recipe)!}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: { legend: { display: false } },
                          scales: {
                            y: { 
                              beginAtZero: true
                            },
                            x: { display: false },
                          },
                        }}
                      />
                    </div>
                  )}
                </CardContent>
                <CardFooter className="p-4 pt-0">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => setSelectedRecipe(recipe)}
                        data-testid={`button-details-${recipe.id}`}
                      >
                        <ChefHat className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>{selectedRecipe?.title}</DialogTitle>
                        <DialogDescription>
                          Ready in {selectedRecipe?.readyInMinutes} minutes • Risk Score: {selectedRecipe?.riskAnalysis?.score}
                          {selectedRecipe?.riskAnalysis && selectedRecipe.riskAnalysis.rawScore > 100 && (
                            <span className="text-xs opacity-75"> (actual: {selectedRecipe.riskAnalysis.rawScore})</span>
                          )}
                        </DialogDescription>
                      </DialogHeader>
                      {selectedRecipe?.riskAnalysis?.hasUnknownIngredients && (
                        <div className="p-3 bg-accent/20 border border-accent rounded-md flex gap-2 items-start">
                          <AlertTriangle className="w-5 h-5 text-accent-foreground shrink-0 mt-0.5" />
                          <div>
                            <p className="text-sm font-medium text-accent-foreground">Incomplete Analysis</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {selectedRecipe.riskAnalysis.unknownIngredients!.length} ingredient(s) not found in database. Risk score reflects only known ingredients.
                            </p>
                          </div>
                        </div>
                      )}
                      {selectedRecipe?.image && (
                        <img
                          src={selectedRecipe.image}
                          alt={selectedRecipe.title}
                          className="w-full h-64 object-cover rounded-md"
                        />
                      )}
                      <div className="space-y-4">
                        {selectedRecipe?.extendedIngredients && (
                          <div>
                            <h4 className="font-semibold mb-2">Ingredients & FODMAP Analysis</h4>
                            <div className="space-y-2">
                              {selectedRecipe.extendedIngredients.slice(0, 10).map((ing: any, i: number) => {
                                const analysis = calculateScore([{ name: ing.name || '', amount: 100 }]);
                                const ingredientData = analysis.breakdown[0];
                                const riskLevel = ingredientData.risk || 0;
                                
                                return (
                                  <div key={i} className="flex items-start gap-2 text-sm">
                                    <Badge 
                                      variant={riskLevel >= 2 ? 'destructive' : riskLevel >= 1 ? 'secondary' : 'default'}
                                      className="shrink-0"
                                    >
                                      {riskLevel >= 2 ? 'High' : riskLevel >= 1 ? 'Med' : 'Low'}
                                    </Badge>
                                    <div className="flex-1">
                                      <div className="font-medium">{ing.original || ing.name}</div>
                                      {ingredientData.fodmap_notes && (
                                        <div className="text-xs text-muted-foreground">{ingredientData.fodmap_notes}</div>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                        {selectedRecipe?.analyzedInstructions?.[0]?.steps && (
                          <div>
                            <h4 className="font-semibold mb-2">Instructions</h4>
                            <ol className="list-decimal list-inside space-y-2">
                              {selectedRecipe.analyzedInstructions[0].steps.map((step: any, i: number) => (
                                <li key={i} className="text-sm">{step.step}</li>
                              ))}
                            </ol>
                          </div>
                        )}
                        <div>
                          <h4 className="font-semibold mb-2">Suggested Low-Risk Swaps</h4>
                          <ul className="space-y-1">
                            {getSubstitutions(
                              calculateScore(
                                (selectedRecipe?.extendedIngredients || []).slice(0, 5).map((ing: any) => ({
                                  name: ing.name || ing.original || '',
                                  amount: 100,
                                }))
                              ).highRisk
                            ).map((swap, i) => (
                              <li key={i} className="text-sm flex items-start gap-2">
                                <span className="text-primary">•</span>
                                <span>{swap}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardFooter>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle data-testid="text-distribution-title">Risk Distribution</CardTitle>
              <CardDescription>Breakdown of recipe risk levels</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <Pie
                  data={getRiskDistribution()}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { position: 'bottom' },
                    },
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {!loading && recipes.length === 0 && !error && apiKey && (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">No recipes found. Try adjusting your filters.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
