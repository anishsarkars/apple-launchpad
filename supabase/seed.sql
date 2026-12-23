-- ============================================================================
-- Launchpad — Supabase Seed Data (Categories, Tags, Demo Developers & Apps)
-- Run after 0001_initial_schema.sql and 0002_rls_and_storage.sql
-- Safe cleanup available via supabase/remove_demo_data.sql
-- ============================================================================

insert into public.categories (slug, name, description, sort_order) values
  ('productivity', 'Productivity', 'Task managers, launchers, calendars, and focus tools.', 1),
  ('developer-tools', 'Developer Tools', 'Editors, terminals, API clients, and native Apple dev utilities.', 2),
  ('design', 'Design', 'Vector graphics, UI prototyping, color, and typography tools.', 3),
  ('utilities', 'Utilities', 'Menu bar helpers, window managers, and everyday essentials.', 4),
  ('ai', 'AI', 'On-device ML and thoughtful AI assistants built for Apple Silicon.', 5),
  ('photography', 'Photography', 'Manual cameras, RAW editors, and photo library tools.', 6),
  ('video-audio', 'Video & Audio', 'Media players, podcast tools, and audio recorders.', 7),
  ('finance', 'Finance', 'Personal budgeting, expense tracking, and portfolio apps.', 8),
  ('education', 'Education', 'Flashcards, language learning, and reference apps.', 9),
  ('lifestyle', 'Lifestyle', 'Travel, weather, cooking, and intentional living.', 10),
  ('health-fitness', 'Health & Fitness', 'Workout tracking, sleep, mindfulness, and HealthKit companions.', 11),
  ('communication', 'Communication', 'Social clients, email, and messaging apps.', 12),
  ('entertainment', 'Entertainment', 'Reading, podcasts, music, and indie media.', 13),
  ('security-privacy', 'Security & Privacy', 'Firewalls, password managers, and privacy utilities.', 14),
  ('writing', 'Writing', 'Markdown editors, journals, and distraction-free notebooks.', 15),
  ('other', 'Other', 'Unique applications that defy neat categories.', 16)
on conflict (slug) do nothing;

insert into public.tags (slug, name) values
  ('swiftui', 'SwiftUI'),
  ('apple-silicon', 'Apple Silicon'),
  ('menu-bar', 'Menu Bar'),
  ('open-source', 'Open Source'),
  ('icloud-sync', 'iCloud Sync'),
  ('keyboard-first', 'Keyboard-First'),
  ('markdown', 'Markdown'),
  ('live-activities', 'Live Activities'),
  ('indie', 'Indie'),
  ('privacy', 'Privacy'),
  ('offline-first', 'Offline-First'),
  ('shortcuts', 'Shortcuts')
on conflict (slug) do nothing;

insert into public.developers (slug, name, description, website_url, is_verified, is_demo) values
  ('raycast', 'Raycast', 'Building the extendable command bar for macOS.', 'https://raycast.com', true, true),
  ('cultured-code', 'Cultured Code', 'Independent German software studio behind Things.', 'https://culturedcode.com', true, true),
  ('craft-docs', 'Craft Docs', 'Creating native documents and notes across Apple platforms.', 'https://www.craft.do', true, true),
  ('panic', 'Panic', 'Portland-based maker of Nova, Transmit, and Mac classics.', 'https://panic.com', true, true),
  ('lux-optics', 'Lux Optics', 'Indie camera team crafting Halide, Spectre, and Kino.', 'https://lux.camera', true, true),
  ('flighty', 'Flighty', 'Focused aviation tracking engineered for iPhone, iPad, and Mac.', 'https://flighty.com', true, true),
  ('tapbots', 'Tapbots', 'Creators of Ivory, Tweetbot, and Pastebot.', 'https://tapbots.com', true, true),
  ('collider-li', 'IINA Project', 'Open-source contributors building a modern macOS media player.', 'https://iina.io', true, true),
  ('ranchero-software', 'Ranchero Software', 'Brent Simmons and contributors preserving open RSS on Apple devices.', 'https://netnewswire.com', true, true),
  ('linearity', 'Linearity', 'Vector design and animation software tailored for Mac and iPad.', 'https://www.linearity.io', true, true),
  ('shiny-frog', 'Shiny Frog', 'Small indie studio crafting Bear notes for Apple devices.', 'https://bear.app', true, true),
  ('objective-development', 'Objective Development', 'Vienna-based Mac security and productivity developers.', 'https://www.obdev.at', true, true),
  ('copilot-money', 'Copilot', 'Personal finance software with native Apple design.', 'https://copilot.money', true, true),
  ('good-snooze', 'Good Snooze', 'Indie Dutch studio building MacWhisper and Vivid.', 'https://goodsnooze.gumroad.com/l/macwhisper', true, true)
on conflict (slug) do nothing;

-- Seed demo apps (linked by slug)
with inserted_apps as (
  insert into public.apps (
    slug, name, tagline, description, icon_url, screenshots,
    category_id, developer_id, pricing_model, price_display, is_price_verified,
    website_url, app_store_url, mac_app_store_url, status, is_hidden_gem, is_demo, published_at
  )
  select
    v.slug, v.name, v.tagline, v.description,
    '/seed/' || v.slug || '-icon.svg',
    jsonb_build_array('/seed/' || v.slug || '-preview.svg'),
    c.id, d.id, v.pricing::pricing_model, v.price_display, false,
    v.website_url, v.app_store_url, v.mac_app_store_url,
    'approved'::app_status, v.is_hidden_gem, true, now() - (v.days_ago || ' days')::interval
  from (values
    ('raycast', 'Raycast', 'A blazingly fast, totally extendable launcher for macOS.', 'Raycast replaces Spotlight with a keyboard-first command palette built for speed.', 'productivity', 'raycast', 'freemium', 'Free core · Optional Pro', 'https://raycast.com', null, null, false, 18),
    ('things-3', 'Things 3', 'Award-winning personal task manager built exclusively for Apple platforms.', 'Things 3 pairs quiet, tactile Apple design with deep GTD-inspired organization.', 'productivity', 'cultured-code', 'paid', 'One-time purchase per platform', 'https://culturedcode.com/things', 'https://apps.apple.com/app/things-3/id904237743', 'https://apps.apple.com/app/things-3/id904280696', false, 25),
    ('craft', 'Craft', 'Structured documents and personal notes with native Apple craft.', 'Craft brings block-based writing, nested cards, and clean typography together.', 'writing', 'craft-docs', 'freemium', 'Free tier · Paid plans', 'https://www.craft.do', 'https://apps.apple.com/app/craft-docs-and-notes-editor/id1487937127', null, false, 12),
    ('nova', 'Nova', 'Panic''s fast, flexible, native code editor built for macOS.', 'Nova is a native Mac code editor featuring built-in file transfer and terminals.', 'developer-tools', 'panic', 'paid', 'Paid license (trial available)', 'https://nova.app', null, null, false, 14),
    ('halide-mark-ii', 'Halide Mark II', 'A pro-grade camera app for iPhone with manual controls and RAW capture.', 'Halide gives photographers tactile manual focus, waveforms, and ProRAW workflows.', 'photography', 'lux-optics', 'subscription', 'Membership or lifetime option', 'https://halide.cam', 'https://apps.apple.com/app/halide-mark-ii-pro-camera/id885697368', null, false, 10),
    ('flighty', 'Flighty', 'Real-time flight tracker with Live Activities and delay predictions.', 'Flighty monitors inbound aircraft, FAA delays, gate changes, and baggage belts.', 'utilities', 'flighty', 'freemium', 'Free · Flighty Pro subscription', 'https://flighty.com', 'https://apps.apple.com/app/flighty-live-flight-tracker/id1358823008', null, false, 6),
    ('ivory', 'Ivory', 'Tapbots'' crafted Mastodon client for iOS, iPadOS, and Mac.', 'Ivory brings Tapbots'' signature typography and synced reading position to Mastodon.', 'communication', 'tapbots', 'subscription', 'Subscription', 'https://tapbots.com/ivory', 'https://apps.apple.com/app/ivory-for-mastodon-by-tapbots/id6444602274', null, false, 8),
    ('iina', 'IINA', 'The modern, open-source media player built for macOS.', 'Built on mpv with a true macOS interface, Picture-in-Picture, and Force Touch.', 'video-audio', 'collider-li', 'free', 'Free & Open Source', 'https://iina.io', null, null, true, 5),
    ('netnewswire', 'NetNewsWire', 'Fast, open-source RSS reader with native Mac and iOS design.', 'NetNewsWire keeps reading calm and private with optional iCloud or Feedbin sync.', 'entertainment', 'ranchero-software', 'free', 'Free & Open Source', 'https://netnewswire.com', 'https://apps.apple.com/app/netnewswire-rss-reader/id1480640210', null, true, 3),
    ('linearity-curve', 'Linearity Curve', 'Precise vector graphic design software tailored for Mac and iPad.', 'Linearity Curve combines responsive Apple Pencil vector illustration with desktop precision.', 'design', 'linearity', 'freemium', 'Free starter · Pro plan', 'https://www.linearity.io/curve', 'https://apps.apple.com/app/linearity-curve-vector-design/id1219074514', null, false, 7),
    ('bear', 'Bear', 'Markdown notes app with clean typography and iCloud sync.', 'Bear offers a quiet writing environment with inline Markdown styling and nested tags.', 'writing', 'shiny-frog', 'freemium', 'Free · Optional Bear Pro', 'https://bear.app', 'https://apps.apple.com/app/bear-markdown-notes/id1016366447', null, false, 4),
    ('little-snitch', 'Little Snitch', 'Host-based application firewall that reveals outgoing Mac connections.', 'Little Snitch makes invisible network traffic visible with granular rules.', 'security-privacy', 'objective-development', 'free_trial', 'Free trial · Paid license', 'https://www.obdev.at/products/littlesnitch', null, null, true, 2),
    ('copilot-money', 'Copilot Money', 'Intelligent personal finance tracker designed natively for Apple devices.', 'Copilot brings clean categorization, recurring bills, and Apple Card integration.', 'finance', 'copilot-money', 'subscription', 'Subscription (trial available)', 'https://copilot.money', 'https://apps.apple.com/app/copilot-track-your-money/id1447330651', null, false, 1),
    ('macwhisper', 'MacWhisper', 'Fast local audio transcription powered by Whisper on Apple Silicon.', 'Transcribe audio or video files locally on your Mac using Apple Silicon.', 'ai', 'good-snooze', 'freemium', 'Free tier · Pro license', 'https://goodsnooze.gumroad.com/l/macwhisper', null, null, true, 1)
  ) as v(slug, name, tagline, description, cat_slug, dev_slug, pricing, price_display, website_url, app_store_url, mac_app_store_url, is_hidden_gem, days_ago)
  join public.categories c on c.slug = v.cat_slug
  join public.developers d on d.slug = v.dev_slug
  on conflict (slug) do nothing
  returning id, slug
)
insert into public.app_platforms (app_id, platform)
select a.id, p.platform::apple_platform
from inserted_apps a
join (values
  ('raycast', 'macos'),
  ('things-3', 'macos'), ('things-3', 'iphone'), ('things-3', 'ipad'), ('things-3', 'universal'),
  ('craft', 'macos'), ('craft', 'iphone'), ('craft', 'ipad'), ('craft', 'universal'),
  ('nova', 'macos'),
  ('halide-mark-ii', 'iphone'), ('halide-mark-ii', 'ipad'),
  ('flighty', 'iphone'), ('flighty', 'ipad'), ('flighty', 'macos'), ('flighty', 'universal'),
  ('ivory', 'iphone'), ('ivory', 'ipad'), ('ivory', 'macos'), ('ivory', 'universal'),
  ('iina', 'macos'),
  ('netnewswire', 'macos'), ('netnewswire', 'iphone'), ('netnewswire', 'ipad'), ('netnewswire', 'universal'),
  ('linearity-curve', 'macos'), ('linearity-curve', 'ipad'), ('linearity-curve', 'iphone'),
  ('bear', 'macos'), ('bear', 'iphone'), ('bear', 'ipad'), ('bear', 'universal'),
  ('little-snitch', 'macos'),
  ('copilot-money', 'iphone'), ('copilot-money', 'ipad'), ('copilot-money', 'macos'), ('copilot-money', 'universal'),
  ('macwhisper', 'macos')
) as p(slug, platform) on p.slug = a.slug
on conflict do nothing;
