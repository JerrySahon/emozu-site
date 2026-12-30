# Emozu site

Live: https://emozu.kids (EN), https://emozu.kids/he/ (HE) and https://emozu.kids/ru/ (RU, link only, noindex).

- `he/` and `ru/` are built in `emozu-kids/site` with `python3 tools/i18n/build.py` and copied here. Do not edit them by hand and do not link to `/ru/`.

- Edit copy in `_src/template.html` (each string is `{{en|ru}}`), privacy in `_src/privacy.html`.
- Build: `python3 _src/build.py`. It writes both languages, privacy pages, 404, sitemap, robots and CNAME.
- Domain and public email live in one place: `DOMAIN` in `_src/build.py`.
- Deploy: push to `main`. GitHub Pages serves the repo root.
- One road to production: merge a pull request into `main`. Before merging, run `python3 _src/build.py` and read the diff. After merging, wait for the green `pages build and deployment` run and open the changed page. There is no test suite and no one-command rollback: `git revert` the commit on `main`, and Pages publishes the previous version.
- A pull request says what appeared, what did not change, what was checked and what was not checked.
- `/investors/` is edited by hand since 3 Dec 2026 (new one-pager, its extra styles are in `investors/op2.css`). `_src/share_pages.py` keeps the page and its PDF while the `<html>` tag carries `data-hand-edited`. To build it from `/invest/` again, port the new copy to `_src/private/invest.html` and remove the attribute. Until then the gated `/invest/` and the personal `/v/` pages still show the earlier copy.
- Form: posts to the Apps Script web app "Emozu form" (`data-endpoint` in the template). Entries land in the Google Sheet "Emozu applications".
- Product images are renders from the canon v1 set (emozu-kb, 02-zhelezo/renders, round 17). Swap them for the Blender studio renders when those are final.

## Crowdfunding
- The home CTAs point to `/crowdfunding/#waitlist` and `/crowdfunding/#back`.
- The two forms use the existing Emozu applications endpoint. Parent rows start with `Parent waitlist`; support interest starts with `Founding backer launch interest`. Valid UTM values are captured in the message. Use the payment provider's payment records for confirmed backing.
- `back_us_url` in `_src/crowdfunding.json` links to the published Gumroad Back Us product. The backing page shows the product button in place of the launch interest form. After changing the URL, run `python3 _src/build.py`.
- `_src/crowdfunding.json` holds the public Gumroad Coffee URL. With no URL, the page collects launch interest. Set the URL after the Emozu merchant and payouts are verified, the Coffee product is available, and the published checkout has been checked at the advertised starting amount. Then run `python3 _src/build.py`.
- `_src/pilot-plan.json` defines the 10-family home pilot and its crowdfunding goal. The progress bar displays recorded sales and shows the date of the latest reconciliation when available. The optional digital widgets should only be configured for an independently approved offer with deliverables.
- The **Sync crowdfunding total** workflow reconciles Back Us purchases from Gumroad every 15 minutes and publishes changes to GitHub Pages. It uses the repository secret `GUMROAD_SALES_TOKEN` with the `view_sales` scope. Only the aggregate and the date of the last change are published. The cutoff in `_src/crowdfunding.json` preserves the previously posted $15 without counting earlier purchases again. Record verified contributions outside Gumroad in `manual_raised_cents` and run the workflow to update the site.
- `/room/` is a fictional interactive room. `/vision/` is the public 13-slide edition with the short trailer.
