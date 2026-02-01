# Shared Styles Library

This library contains shared styles that are used across all applications in the monorepo.

## Usage

The shared styles are automatically included in all applications via their `project.json` configurations.

### In project.json

```json
"styles": [
  "libs/shared-styles/src/styles.scss",
  "apps/your-app/src/styles.css"
]
```

## Structure

- **`styles.scss`** - Main entry point that applications import
- **`_material-theme.scss`** - Angular Material theme configuration

## Material Theme

Currently using the **Indigo Pink** pre-built theme from Angular Material.

### Available Pre-built Themes

To change the theme, edit `_material-theme.scss` and replace the import:

- `@angular/material/prebuilt-themes/indigo-pink.css` (current)
- `@angular/material/prebuilt-themes/deeppurple-amber.css`
- `@angular/material/prebuilt-themes/pink-bluegrey.css`
- `@angular/material/prebuilt-themes/purple-green.css`

### Custom Theming

For custom themes, you can use SCSS and Material's theming APIs. See the [Angular Material Theming Guide](https://material.angular.io/guide/theming).

## Adding New Shared Styles

1. Create a new partial file (e.g., `_utilities.scss`)
2. Import it in `styles.scss`:
   ```scss
   @import './_material-theme.scss';
   @import './_utilities.scss';
   ```

## Federation Compatibility

These styles work seamlessly with Native Federation. The Material packages (`@angular/material` and `@angular/cdk`) are automatically shared as singletons via the `shareAll()` configuration in each application's `federation.config.js`.
