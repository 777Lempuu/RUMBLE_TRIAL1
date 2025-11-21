import ingredientsData from '@shared/ingredients.json';
import type { UserIngredient, RiskResult, Ingredient } from '@shared/types';

const ingredientAliases: Record<string, string> = {
  'apple': 'Apple',
  'apples': 'Apple',
  'banana': 'Banana (unripe)',
  'bananas': 'Banana (unripe)',
  'blueberry': 'Blueberries',
  'strawberry': 'Strawberries',
  'orange': 'Orange',
  'oranges': 'Orange',
  'pineapple': 'Pineapple',
  'pear': 'Pear',
  'pears': 'Pear',
  'beans': 'Beans (black, 1/4 cup)',
  'black beans': 'Beans (black, 1/4 cup)',
  'lentils': 'Lentils (1/4 cup)',
  'broccoli': 'Broccoli (heads, 3/4 cup)',
  'carrot': 'Carrot',
  'carrots': 'Carrot',
  'cucumber': 'Cucumber',
  'cucumbers': 'Cucumber',
  'eggplant': 'Eggplant',
  'onion': 'Onion',
  'onions': 'Onion',
  'garlic': 'Garlic',
  'spinach': 'Spinach (baby)',
  'potato': 'Potato',
  'potatoes': 'Potato',
  'zucchini': 'Zucchini',
  'cauliflower': 'Cauliflower',
  'brussels sprouts': 'Brussels Sprouts (2)',
  'oats': 'Oats',
  'quinoa': 'Quinoa (1 cup cooked)',
  'rice': 'Rice (white, 1 cup)',
  'white rice': 'Rice (white, 1 cup)',
  'bread': 'Wheat Bread (1 slice)',
  'wheat bread': 'Wheat Bread (1 slice)',
  'cornflakes': 'Cornflakes (1 cup)',
  'popcorn': 'Popcorn (2 cups)',
  'milk': "Cow's Milk (1 cup)",
  "cow's milk": "Cow's Milk (1 cup)",
  'lactose-free milk': 'Lactose-Free Milk',
  'cheese': 'Cheddar Cheese (2 slices)',
  'cheddar': 'Cheddar Cheese (2 slices)',
  'yogurt': 'Yogurt (lactose-free, 3/4 cup)',
  'almond milk': 'Almond Milk (unsweetened)',
  'chicken': 'Chicken (plain)',
  'egg': 'Eggs',
  'eggs': 'Eggs',
  'tofu': 'Tofu (firm)',
  'peanuts': 'Peanuts (2 tbsp)',
  'peanut': 'Peanuts (2 tbsp)',
  'walnuts': 'Walnuts (15 halves)',
  'walnut': 'Walnuts (15 halves)',
  'cashews': 'Cashews',
  'cashew': 'Cashews',
  'maple syrup': 'Maple Syrup (2 tbsp)',
  'honey': 'Honey',
  'olive oil': 'Olive Oil',
  'butter': 'Butter',
  'ketchup': 'Ketchup (1 tbsp)',
  'soy sauce': 'Soy Sauce',
  'mustard': 'Mustard',
  'dark chocolate': 'Dark Chocolate (5 squares)',
  'chocolate': 'Dark Chocolate (5 squares)',
  'avocado': 'Avocado (1/2 cup)',
  'mango': 'Mango',
  'mangos': 'Mango',
  'peach': 'Peach',
  'peaches': 'Peach',
  'kale': 'Kale',
  'sweet potato': 'Sweet Potato (1/2 cup)',
  'sweet potatoes': 'Sweet Potato (1/2 cup)',
  'buckwheat': 'Buckwheat (1 cup cooked)',
  'tempeh': 'Tempeh',
  'pumpkin seeds': 'Pumpkin Seeds',
};

function findIngredient(name: string): Ingredient | undefined {
  const normalized = name.toLowerCase().trim();
  
  if (ingredientAliases[normalized]) {
    const aliasName = ingredientAliases[normalized];
    return ingredientsData.ingredients.find(i => i.name === aliasName);
  }
  
  const exactMatch = ingredientsData.ingredients.find(
    i => i.name.toLowerCase() === normalized
  );
  if (exactMatch) return exactMatch;
  
  return undefined;
}

export function calculateScore(ingredientsArray: UserIngredient[]): RiskResult {
  let totalRisk = 0;
  const chartData: { name: string; risk: number }[] = [];
  const highRisk: string[] = [];
  const breakdown: Array<UserIngredient & Partial<Ingredient>> = [];
  let knownIngredientCount = 0;

  ingredientsArray.forEach(ing => {
    const found = findIngredient(ing.name);
    
    if (found) {
      const amountFactor = ing.amount / 100;
      const riskContrib = found.risk * amountFactor;
      totalRisk += riskContrib;
      knownIngredientCount++;
      chartData.push({ name: found.name, risk: riskContrib * 50 });
      
      if (found.risk >= 2) {
        highRisk.push(found.name);
      }
      
      breakdown.push({ amount: ing.amount, ...found });
    } else {
      breakdown.push({ ...ing, risk: undefined, fodmap_notes: 'Not in database' });
    }
  });

  const avgRisk = knownIngredientCount > 0 ? totalRisk / knownIngredientCount : 0;
  const rawScore = Math.round(avgRisk * 50);
  const score = Math.min(100, rawScore);
  const unknownIngredients = breakdown
    .filter(item => item.risk === undefined)
    .map(item => item.name);
  const hasUnknownIngredients = unknownIngredients.length > 0;
  
  return { score, rawScore, chartData, highRisk, breakdown, hasUnknownIngredients, unknownIngredients };
}

const swapMap: Record<string, string[]> = {
  'Beans (black, 1/4 cup)': ['Lentils (1/4 cup)', 'Tofu (firm)', 'Chicken (plain)'],
  'Onion': ['Carrot', 'Zucchini', 'Spinach (baby)'],
  'Apple': ['Banana (unripe)', 'Blueberries', 'Orange'],
  'Garlic': ['Spinach (baby)', 'Carrot', 'Kale'],
  'Pear': ['Strawberries', 'Orange', 'Pineapple'],
  'Cauliflower': ['Broccoli (heads, 3/4 cup)', 'Carrot', 'Zucchini'],
  'Wheat Bread (1 slice)': ['Oats', 'Rice (white, 1 cup)', 'Quinoa (1 cup cooked)'],
  "Cow's Milk (1 cup)": ['Lactose-Free Milk', 'Almond Milk (unsweetened)', 'Yogurt (lactose-free, 3/4 cup)'],
  'Cashews': ['Peanuts (2 tbsp)', 'Pumpkin Seeds', 'Walnuts (15 halves)'],
  'Honey': ['Maple Syrup (2 tbsp)', 'Dark Chocolate (5 squares)'],
  'Avocado (1/2 cup)': ['Cucumber', 'Zucchini', 'Eggplant'],
  'Mango': ['Pineapple', 'Strawberries', 'Blueberries'],
  'Peach': ['Orange', 'Strawberries', 'Banana (unripe)'],
};

const categorySwaps: Record<string, string[]> = {
  Legume: ['Lentils (1/4 cup)', 'Tofu (firm)'],
  Fruit: ['Banana (unripe)', 'Strawberries', 'Orange', 'Blueberries'],
  Vegetable: ['Carrot', 'Cucumber', 'Zucchini', 'Spinach (baby)'],
  Grain: ['Oats', 'Rice (white, 1 cup)', 'Quinoa (1 cup cooked)'],
  Dairy: ['Lactose-Free Milk', 'Yogurt (lactose-free, 3/4 cup)'],
  Nuts: ['Peanuts (2 tbsp)', 'Pumpkin Seeds'],
  Protein: ['Chicken (plain)', 'Eggs', 'Tofu (firm)', 'Tempeh'],
};

export function getSubstitutions(highRiskNames: string[]): string[] {
  const recs: string[] = [];
  
  highRiskNames.slice(0, 3).forEach(name => {
    let subs = swapMap[name];
    
    if (!subs) {
      const highFound = ingredientsData.ingredients.find(i => i.name === name);
      if (highFound && categorySwaps[highFound.category]) {
        subs = categorySwaps[highFound.category];
      } else {
        subs = ['Carrot', 'Potato', 'Oats'];
      }
    }
    
    const highFound = ingredientsData.ingredients.find(i => i.name === name);
    
    if (highFound) {
      const filteredSubs = subs.filter(subName => {
        const subFound = ingredientsData.ingredients.find(i => i.name === subName);
        return subFound && subFound.risk < highFound.risk;
      });
      
      filteredSubs.slice(0, 3).forEach(subName => {
        const subFound = ingredientsData.ingredients.find(i => i.name === subName);
        if (subFound) {
          const percentCut = Math.round(((highFound.risk - subFound.risk) / (highFound.risk || 1)) * 100);
          recs.push(`Swap ${name} for ${subName} to cut risk by ${percentCut}%`);
        }
      });
    }
  });
  
  return recs.length ? recs : ['Try low-risk basics like carrots, oats, or rice for swaps.'];
}
