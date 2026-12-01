# Tuntuni Electronics

A static React + TypeScript catalog for electronics and smart automation products. Inventory is published from JSON files in the repository. The admin workspace uses browser-local storage and downloads; it does not connect to a backend, database, API, payment service, or authentication provider.

## Requirements

- Node.js 22 or newer
- npm
- A GitHub account for free static hosting (optional)

## Setup and local development

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Public routes use the URL hash so product pages also work when hosted directly on GitHub Pages:

- `#/` — homepage
- `#/catalog` — published product catalog
- `#/product/product-id` — product details
- `#/cart` — local cart
- `#/automation` — custom automation enquiry
- `#/admin` — inventory workspace (local development only; unavailable in production)

## Build and preview

```sh
npm run build
npm run preview
```

The static production site is written to `dist/`.

## Inventory files and data fields

Published products live in `src/data/inventory.json`. Categories and subcategories live in `src/data/categories.json`. The product model supports:

- `id`, `name`, `sku`, `category`, `subcategory`, `description`
- `image`, `price`, `discountPrice`, `unit`
- `stockQuantity`, `minimumOrderQuantity`, `availability`
- `features`, `specifications`, `warranty`, `tags`, `featured`
- `relatedProducts`, `datasheet`, and `deliveryInformation`

Use `null` for an unknown price or quantity; the catalog never invents those values. Availability accepts `available`, `unavailable`, `out-of-stock`, `quote`, or `discontinued`. A blank price or quote availability is displayed as “Request a Quote”. The starter listings currently use illustrative sample prices in INR for preview/testing only; they are marked “Sample price” in the catalog and should be replaced with verified prices before publishing. Replace or remove the sample products before launch.

## Manage products and categories

Run `npm run dev`, then open `#/admin` in that local development app. The workspace allows product creation, editing, duplication and deletion; category and subcategory edits; product search and filtering; and image URLs or temporary local image previews. The deployed GitHub Pages build does not expose the workspace route or a navigation link to it.

Edits are isolated from the public catalog. Click **Save Working Inventory** to persist changes in that browser's local storage. Browser storage is device- and browser-specific; it does not publish changes or synchronize with visitors. Export the updated files and commit them to publish.

Category rename updates products assigned to the old category name. A category containing products cannot be deleted until those products have been reassigned or removed.

### Product images

For published images, optimize files (WebP is recommended) and put them in:

```text
public/images/products/
```

Reference them in inventory using paths such as `/images/products/smart-switch.webp`. The browser upload control is only a temporary preview for the current management session. It does not publish or embed the image. Copy the optimized image into the repository and set its path in the product editor before exporting.

## CSV import and export

In the admin workspace, open **Import / Export** to export working products as CSV or JSON or download an empty CSV template. CSV imports are previewed and validated before replacing the working product list. Unknown columns are reported rather than silently discarded.

CSV columns:

```text
id,name,sku,category,subcategory,description,price,discountPrice,stockQuantity,minimumOrderQuantity,availability,warranty,image,featured,unit,features,tags,specifications,relatedProducts,datasheet,deliveryInformation
```

Use `|` between multiple feature, tag, or related-product values. `specifications` is a JSON object in one CSV cell, for example `{"Voltage":"5V","Protocol":"WiFi"}`. CSV exports use standard quote escaping. JSON import/export preserves nested product fields.

An inventory import replaces the current **working** products only after confirmation; it never changes the published inventory file automatically. Categories are managed in the category editor and exported separately as JSON.

## Local changes and publishing inventory

1. Make changes to products and categories under `#/admin`.
2. Click **Save Working Inventory** if you want to retain them in this browser.
3. Use the catalog preview to review local working products.
4. Export `inventory.json`; export `categories.json` too when categories changed.
5. Replace `src/data/inventory.json` and `src/data/categories.json` in the project with the exported files.
6. Copy new product images to `public/images/products/` and check their paths.
7. Commit and push the files to the repository's `main` branch.
8. GitHub Actions builds and deploys the site. Check the public URL after the workflow completes.

The inventory editor is intentionally excluded from the production user interface and is used from the owner's local development app. This is not online authentication: a static GitHub Pages application cannot securely provide a private, remotely accessible admin. Do not store credentials, private customer information, or secrets in the app or catalog.

## Configure WhatsApp and business details

Edit `src/data/businessConfig.ts`:

```ts
const businessConfig = {
  name: 'Tuntuni Electronics',
  whatsappNumber: '918820521007', // digits only, country code included
  email: '',
  address: '',
  // ...
}
```

Set `whatsappNumber` to the business number as digits only (include the country code, omitting `+`, spaces, and punctuation). The current configured number uses India's `91` country code. Booking, product questions, and custom solution messages use this value. Business name, email, address, social links and hours also belong here. Rebuild and deploy after changing the file. Confirm that this number is active on WhatsApp.

## Cart, bookings and custom enquiries

The cart is client-side and stored in local storage on the customer's device. Quantities respect minimum order quantities and known stock limits. The cart total is an estimate; quote-based or missing prices are not fabricated.

Booking, product-information, and automation forms compose a message with the provided details and open the configured official `wa.me` link. No payment is taken and no booking or enquiry is stored or confirmed by this site. Customers must send the prepared message in WhatsApp to complete the enquiry. Booking form data is not saved by the app.

## GitHub Pages deployment

1. Create an empty repository on GitHub (without generating a README or license), then from the project directory:

   ```sh
   git init -b main
   git add .
   git commit -m "Create Tuntuni Electronics catalog"
   git remote add origin https://github.com/OWNER/REPOSITORY.git
   git push -u origin main
   ```

   Replace `OWNER` and `REPOSITORY` with your GitHub account and repository name.
2. In **Settings → Pages → Build and deployment**, choose **GitHub Actions** as the source.
3. Ensure the workflow file `.github/workflows/deploy.yml` is present on `main`.
4. Push future commits to `main`. The action installs dependencies with `npm ci`, builds the Vite site, and deploys the `dist/` folder.
5. Use the URL shown under the repository's Pages settings.

Vite's relative base and hash-based routes support both project and user/organization GitHub Pages URLs. No environment variables, secrets, backend configuration, or paid services are required.

### Connect a Hostinger domain

The project includes `public/CNAME` for `swiftpick.co.in`; Vite copies it into the deployed site. To finish connecting the domain:

1. In Hostinger, open **Domains → swiftpick.co.in → DNS / Nameservers → DNS records**.
2. Add or update these records. Remove conflicting records for the same host if Hostinger reports a conflict, but keep unrelated email records such as MX records.

   | Type | Name / Host | Points to | TTL |
   | --- | --- | --- | --- |
   | A | `@` | `185.199.108.153` | Default |
   | A | `@` | `185.199.109.153` | Default |
   | A | `@` | `185.199.110.153` | Default |
   | A | `@` | `185.199.111.153` | Default |
   | CNAME | `www` | `arifkhan-cloud.github.io` | Default |

3. In GitHub, open **arifkhan-cloud/tuntuni-electronics → Settings → Pages**. Under **Custom domain**, enter `swiftpick.co.in` and save. This may show as pending while DNS propagates.
4. Wait for DNS to propagate, then return to **Settings → Pages** and enable **Enforce HTTPS** once GitHub makes it available.
5. Push the `public/CNAME` change to `main` and wait for the Pages deployment to finish. Check both `https://swiftpick.co.in` and `https://www.swiftpick.co.in`.

DNS changes can take time to propagate. Do not configure a Hostinger website redirect in place of these DNS records; GitHub Pages must receive the domain directly.

## Test the public site

Run the production build locally and serve the output with Vite's preview:

```sh
npm run build
npm run preview
```

Check homepage and catalog navigation, product details, filters, cart quantity controls, admin editing and local persistence, JSON/CSV round trips, category exports, temporary image previews, booking message generation (after configuring a test number), and the published Pages URL. Use browser responsive tools at 360, 375, 390, 430, 768px and desktop widths.
