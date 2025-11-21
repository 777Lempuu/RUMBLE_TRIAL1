# Rumble Risk Analyzer

## Overview
A computational gastronomy web application that analyzes meal ingredients for GI risk using FODMAP-based scoring. Built with React, TypeScript, Tailwind CSS, and fullstack JavaScript architecture.

## Features

### Analyzer Tab
- Manual ingredient input with autocomplete (50+ ingredient database)
- Variable amount tracking (1-500g per ingredient)
- Real-time risk calculation with FODMAP-based scoring
- Visual breakdown with Chart.js horizontal bar charts
- Color-coded risk badges (green/yellow/red for low/medium/high)
- Ingredient substitution suggestions for high-risk items
- Unknown ingredient warnings with AlertTriangle icon

### Explorer Tab
- Recipe discovery via Spoonacular API integration
- Diet and cuisine filtering
- Serving size multiplier (1x-5x) for portion analysis
- Cached risk analysis per recipe
- Top risk contributors displayed on cards
- Recipe detail modals with full ingredient breakdowns
- Unknown ingredient filtering and warnings
- Risk distribution pie chart

## Technical Architecture

### Data Model (`shared/schema.ts`)
- 50+ ingredient dataset with FODMAP risk levels (0-2)
- Fiber content, category classifications, and notes
- Deterministic ingredient matching via alias map
- Insert/select schemas using drizzle-zod

### Risk Calculation (`client/src/lib/calculateRisk.ts`)
- Formula: `avgRisk * 50` where `avgRisk = totalRisk / knownIngredientCount`
- `totalRisk = sum(ingredient.risk * (amount / 100))`
- Dual score system:
  - `rawScore`: Unclamped (0-infinity), used for filtering/sorting
  - `score`: Clamped at 100, used for user-facing display
- Amount factor scales linearly (no cap), allowing 1-500g tracking
- Unknown ingredients excluded from both numerator and denominator

### Storage
- In-memory storage (MemStorage) as per fullstack_js template requirements
- No database persistence needed for this application

## Data Sources

### Ingredient Amounts
- **Analyzer**: Uses real user-entered amounts (1-500g per ingredient) - fully accurate
- **Explorer**: Fetches actual ingredient amounts from Spoonacular's nutrition endpoints (`/recipes/{id}/information?includeNutrition=true`)
  - Extracts metric gram amounts from `measures.metric.amount`
  - Applies serving size multiplier (1x-5x) to real base amounts
  - Falls back to 100g if nutrition data unavailable
  - Both tabs use same calculateScore() logic with real gram amounts

### Unknown Ingredient Handling
- Ingredients not in database are marked with AlertTriangle warnings
- Excluded from score calculations (both numerator and denominator)
- Explorer provides checkbox to hide/show recipes with unknowns
- Prominent banner shows count of recipes with incomplete data
- Default: Show all recipes (users opt-in to hide unknowns)

## Recent Changes (November 21, 2025)

### Bug Fixes
- Corrected score formula: `rawScore = avgRisk * 50` (was incorrectly `* 10`)
- Removed amount_factor cap - now scales freely up to 500g
- Fixed chart data normalization - charts and scores use same scale
- Added rawScore visibility when >100 in UI
- Fixed emoji violation - using AlertTriangle from lucide-react

### UX Improvements
- Added serving size multiplier to Explorer (1x-5x)
- Improved unknown ingredient warnings (banner + per-card + modal)
- Added checkbox to exclude/include recipes with unknowns
- Default to showing all recipes with clear warnings
- Added counts and badges for unknown ingredient status

## Project Structure
- `client/src/pages/analyzer.tsx` - Manual ingredient analysis
- `client/src/pages/explorer.tsx` - Recipe discovery with Spoonacular
- `client/src/lib/calculateRisk.ts` - Risk calculation engine
- `shared/ingredients.json` - 50+ ingredient FODMAP database
- `shared/types.ts` - TypeScript interfaces
- `client/src/index.css` - Color scheme and theming

## Running the Project
```bash
npm run dev
```
This starts an Express server for the backend and a Vite server for the frontend on port 5000.
