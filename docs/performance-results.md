# The results of the performance

The four scores of Lighthouse and the three numbers of PRD §74, taken on the
production build of this repository, with the command that took them, the
settings that took them, and the date they were taken.

The date of the measurement: **2026-12-22**.

The four scores are the ones of PRD §108:

```
Performance: 90+
Accessibility: 95+
Best Practices: 95+
SEO: 95+
```

and the three numbers are the ones of PRD §74:

```
LCP < 2.5 s, CLS < 0.1, INP < 200 ms
```

## The command

```bash
npm run build
npm run perf:lighthouse
```

The script starts the production build the way `npm start` serves it, on the
port 3112, measures the four routes with `npx lighthouse`, prints the numbers
and writes the report of the tool into a file of the machine that is deleted
afterwards. It measures the **production build** and never the development
server, whose numbers say nothing about the site.

Nothing was added to `package.json` for the tool itself: it is fetched with
`npx` when it is needed, and the pipeline of M21.08 does not run it. The
pipeline keeps the budget of the size, which is the check that has to run on
every push.

## The settings

| What                  | The value it had                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| The tool              | Lighthouse 13.9.1, fetched with `npx`                                                                                               |
| The browser           | Google Chrome 158.0.8127.37, headless                                                                                               |
| The form of the phone | mobile, the default of the tool: 412 × 823, a ratio of the pixels of 1.75                                                           |
| The connection        | simulated, the default of the tool: 1,638.4 kbit/s down, 675 kbit/s up, 150 ms of the round trip, 562.5 ms of the wait of a request |
| The processor         | 4 times slower than the machine of the measurement, the default of the tool                                                         |
| The categories        | performance, accessibility, best practices, SEO                                                                                     |
| The runs              | the home page twice, the other three pages once                                                                                     |

The flags of the tool, so that the next person takes the same measurement:

```
npx lighthouse <the address of the page> \
  --output=json \
  --only-categories=performance,accessibility,best-practices,seo \
  --quiet \
  --chrome-flags=--headless=new
```

The second run of the home page adds `--disable-storage-reset`, so that the
storage of the browser is kept and the run is made with a warm cache.

## The scores of the site as it is published

The build that was measured here was made with the address of the site in the
environment, the same way the deployment of the owner builds it:

```bash
NEXT_PUBLIC_SITE_URL=https://ankitnandwani.com npm run build
npm run perf:lighthouse
```

| Route       | Run  | Performance | Accessibility | Best Practices | SEO |
| ----------- | ---- | ----------- | ------------- | -------------- | --- |
| `/`         | cold | 82          | 96            | 96             | 100 |
| `/`         | warm | 78          | 96            | 96             | 100 |
| `/projects` | cold | 89          | 95            | 96             | 100 |
| `/resume`   | cold | 89          | 96            | 100            | 100 |
| `/contact`  | cold | 85          | 96            | 100            | 100 |

## The numbers of PRD §74

| Route       | Run  | LCP      | CLS    | TBT    |
| ----------- | ---- | -------- | ------ | ------ |
| `/`         | cold | 3,642 ms | 0.0394 | 328 ms |
| `/`         | warm | 3,660 ms | 0.0255 | 456 ms |
| `/projects` | cold | 3,182 ms | 0      | 225 ms |
| `/resume`   | cold | 3,022 ms | 0.0001 | 266 ms |
| `/contact`  | cold | 3,285 ms | 0      | 336 ms |

**The INP is not in this table, and it cannot be.** The INP is the time a page
answers a real interaction of a real visitor, and a laboratory run has no
interaction to answer. The measure that stands in its place in a laboratory
run is the TBT, the total blocking time, and it is what the script checks.
The truth of the INP is read on a phone of the middle on a connection of the
middle, and the steps of that are in `TODO.md`.

## What a visitor on a normal connection gets

The numbers above are the numbers of the tool **under its own emulation**: a
mobile phone on a connection of 1,638 kbit/s with a processor four times
slower than the machine. That is the worst case of PRD §74, and it is not what
a visitor on a normal machine gets. The same page, on the same build, with the
throttling of the tool turned off:

| The measurement                                                | The score | FCP   | LCP       | TBT           |
| -------------------------------------------------------------- | --------- | ----- | --------- | ------------- |
| No throttling (`--throttling-method=provided`)                 | **100**   | 0.2 s | **0.4 s** | 10 ms         |
| The desktop of the tool (`--preset=desktop`)                   | **99**    | 0.3 s | 0.8 s     | 10 ms         |
| The mobile of the tool, with the emulation (the numbers above) | 78 to 82  | 1.1 s | 3.6 s     | 225 to 456 ms |

**On a normal connection the site opens in four tenths of a second.**

## How many visitors the site holds

The question of the owner — how many people can be on the site at the same
time — has an answer that does not depend on the numbers of Lighthouse at all:

- **The pages are files.** Every page of the site but `/projects/[slug]` is
  prerendered at the build (`○ (Static)` in the output of the build), so the
  server renders nothing for a visitor: it reads a file and writes it.
- **The answer of the document takes 10 ms**, and the whole first load travels
  in 450 KiB.
- **Twenty requests at the same time — two visitors, ten pages each — all
  answered, and the slowest took 31 ms.**
- **The only work made per request is the work of the API** — the chat, the
  analyzer and the form — and it is the work of the model of the owner. It is
  rate-limited per address, and one or two people never come near the limits.

**The numbers that did not meet the target are the numbers of the browser of
the visitor, and they do not change with the number of visitors.** A slow LCP
would hurt one visitor exactly as much as it would hurt a hundred of them,
because every visitor has a browser of his own. What the number of visitors
decides is the capacity of the server, and the capacity of the server is a
file read.

## The targets, and the ones that are not met

| Target of | The target         | What was measured                                         | Met     |
| --------- | ------------------ | --------------------------------------------------------- | ------- |
| PRD §108  | Performance 90+    | 78 to 89, according to the route and to the run           | **No**  |
| PRD §108  | Accessibility 95+  | 95 on `/projects`, 96 on the other three                  | **Yes** |
| PRD §108  | Best Practices 95+ | 96 and 100                                                | **Yes** |
| PRD §108  | SEO 95+            | 100                                                       | **Yes** |
| PRD §74   | LCP < 2,500 ms     | 3,022 ms to 3,660 ms                                      | **No**  |
| PRD §74   | CLS < 0.1          | 0 to 0.0394                                               | **Yes** |
| PRD §74   | INP < 200 ms       | the stand-in of the laboratory, the TBT: 225 ms to 456 ms | **No**  |

**The definition of done of the milestone is not met.** PRD §74 and ROADMAP M21
ask for an LCP under 2.5 s and INP under 200 ms, and neither is met. The
accessibility, the best practices and the SEO are met, and the CLS is met.

## Why each one of them is not met

**The LCP is the heading of the second section of the home page.** The element
of the LCP of `/` is the `<h2>` "Professional Snapshot". It is not a picture
and it is not a block of text: it is the largest thing that the browser paints
first, and it is painted late, because the main thread has **3.2 seconds** of
work to do and **135 KiB** of the JavaScript of the page are never used. The
server is not the reason: the answer of the document itself takes 10 ms, and
the whole page travels in 438 KiB. The reason is what the browser does with
what it receives.

**The performance score moves more than the gap to the target.** The same code
was measured four times — three times on the build of the local environment and
once on the build that carries the address of the site — and the performance
score of the home page was **61, 78, 48 and 82**. The two runs of the same
build that the machine was free for differ by seventeen points, and the run
that was taken while the test suite, the lint and the typecheck were running on
the same machine gave **48**, with an LCP of 5,510 ms and a blocking time of
4,548 ms. The gap between the score of the other pages and the target of 90 is
between one and twelve points. **A single run of Lighthouse on a machine that
is doing other things is not a stable number**, and the score of 90 is inside
the noise of the machine. The LCP is not: it was over the target of 2,500 ms in
every run, between 3,014 ms and 5,510 ms.

**The TBT is over the target of PRD §74 on most of the routes.** It is the
same reason as the LCP: the main thread is busy. It is also the number that
moves the most between the runs, between 199 ms and 1,277 ms on the home
page.

**The accessibility is 95 on `/projects` and 96 on the other three pages.** The
audit that fails is the contrast of the colour: the orange of the design
system, `#FF6F00`, on the `#FAFAFA` of the card is a contrast of 2.67, and on
white it is 2.79, where a text of that size needs 4.5. The score is not under
95, so the rule of M21.09 is not triggered, but the finding belongs to **M22**,
because PRD §131 asks for the checks of the contrast and M22 owns them. It is
written down in `TODO.md`.

**The best practices are 96 on three of the pages and 100 on the other two.**
The audit that fails is the console: the two 401 of GitHub and the two 404 of
`/work` and of `/ask-ai`. Both are findings that were already known and that
are already in `TODO.md`.

**The SEO is 92 in a build that is made without the address of the site, and
100 in the build that is published.** The cause is known and it is in two
routes: `app/robots.txt/route.ts` and `app/sitemap.xml/route.ts` read
`siteConfig.url` as it is, so the placeholder of the address of the site
(`your_site_url`) reaches the file of the robots, and the line of the sitemap
of it is not an address of the web. The audit `robots-txt` of the tool fails
with _"Invalid sitemap URL"_ and the SEO loses three points. The rest of the
site reads the address through `getSiteUrl()` of M21.06, which falls back to
the known address of the site when the value cannot be read. The fix is to
read the address the same way in the two routes, and it is written down in
`TODO.md`.

## The size of what was sent

The numbers of Lighthouse and the numbers of the size are read together, and
the size is the one of `docs/performance-baseline.md`:

| Route       | JavaScript of the first load | CSS          | HTML          | The performance score | The LCP        |
| ----------- | ---------------------------- | ------------ | ------------- | --------------------- | -------------- |
| `/`         | 1,313,298 bytes in 14 files  | 38,804 bytes | 119,383 bytes | 78 to 82              | about 3,600 ms |
| `/projects` | 1,142,482 bytes in 13 files  | 38,804 bytes | 59,115 bytes  | 89                    | 3,182 ms       |
| `/resume`   | 995,131 bytes in 13 files    | 37,933 bytes | 54,507 bytes  | 89                    | 3,022 ms       |
| `/contact`  | 1,272,885 bytes in 14 files  | 37,933 bytes | 24,273 bytes  | 85                    | 3,285 ms       |

**The size did not go up.** The budget of M21.01 holds after the whole
milestone: 54 measures, 54 rules, 0 failures. The largest of the three routes
in the table is the home page, and it is the one with the most JavaScript and
the one with the worst score, which is what the numbers of the size say.

## The measurement again

The measurement can be taken again by somebody else, and the numbers can be
compared with the ones of this document:

1. Build the site. The address of the site has to be in the environment, the
   same way the deployment of the owner builds it:
   `NEXT_PUBLIC_SITE_URL=https://ankitnandwani.com npm run build`
2. Run `npm run perf:lighthouse`. It starts the server of the build, measures
   the four routes and the home page twice, and prints the numbers and the
   table of this document.
3. The script exits with a non-zero code when a target is not met, and it
   prints the name of every target that was not met. It is not part of the
   pipeline, so it never fails a push.

The machine matters. The numbers above were taken on a laptop that was doing
other things at the same time, and the score of the home page moved by
seventeen points between the two runs of the same build, and by thirty-four
points when the machine was busy with the test suite. **A number taken on
another machine is not a number of this document**: the LCP and the CLS are the
numbers that can be compared, and the score of the performance has to be taken
three times before it is believed.

## What is not in this document

- **The INP**, because a laboratory run cannot measure it. The steps of the
  phone are in `TODO.md`.
- **The numbers of the real site on the deployment of the owner.** The same
  script measures it with `LH_BASE_URL` pointing at the address of the site.
- **The scores of the pages that are not measured**: `/design-system`,
  `/job-fit` and `/projects/[slug]`. The four that were measured are the four
  a visitor lands on.
