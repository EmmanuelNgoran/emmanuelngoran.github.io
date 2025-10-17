# Personal Blog Setup Guide: Jekyll + Tailwind CSS

This guide will walk you through setting up a personal blog using Jekyll with Tailwind CSS for modern, responsive styling.

## Prerequisites

Before starting, ensure you have the following installed:

- **Ruby** (version 2.5 or higher)
- **RubyGems**
- **GCC** and **Make** (for native extensions)
- **Node.js** and **npm** (for Tailwind CSS)
- **Git**

### Installing Prerequisites on Windows

```powershell
# Install Ruby using RubyInstaller
# Download from: https://rubyinstaller.org/
# Choose "Ruby+Devkit" version

# Install Node.js
# Download from: https://nodejs.org/
# Choose LTS version

# Verify installations
ruby --version
gem --version
node --version
npm --version
```

## Step 1: Install Jekyll

```powershell
# Install Jekyll and Bundler gems
gem install jekyll bundler

# Verify Jekyll installation
jekyll --version
```

## Step 2: Create a New Jekyll Site

```powershell
# Navigate to your project directory
cd c:\DEV\Blog\personnal_blog

# Create a new Jekyll site (use . to create in current directory)
jekyll new . --force

# Or create in a subdirectory
# jekyll new my-blog
# cd my-blog
```

## Step 3: Basic Jekyll Site Structure

After creation, your site will have this structure:

```
personnal_blog/
├── _config.yml          # Site configuration
├── _posts/              # Blog posts directory
├── _layouts/            # HTML templates
├── _includes/           # Reusable HTML snippets
├── _sass/               # Sass stylesheets
├── assets/              # CSS, JS, images
├── Gemfile              # Ruby dependencies
├── index.markdown       # Homepage
└── about.markdown       # About page
```

## Step 4: Configure Jekyll (_config.yml)

Update your `_config.yml` file:

```yaml
title: Your Blog Title
email: your-email@example.com
description: >-
  A personal blog about web development, technology, and life.
baseurl: ""
url: "https://yourusername.github.io"
twitter_username: yourusername
github_username: yourusername

# Build settings
markdown: kramdown
theme: minima
plugins:
  - jekyll-feed
  - jekyll-sitemap
  - jekyll-seo-tag

# Exclude files from processing
exclude:
  - node_modules/
  - package*.json
  - tailwind.config.js
  - postcss.config.js
  - .gitignore
  - README.md
```

## Step 5: Install and Configure Tailwind CSS

### 5.1 Initialize npm and Install Dependencies

```powershell
# Initialize package.json
npm init -y

# Install Tailwind CSS and dependencies
npm install -D tailwindcss @tailwindcss/typography autoprefixer postcss postcss-cli

# Create Tailwind config file
npx tailwindcss init -p
```

### 5.2 Configure Tailwind (tailwind.config.js)

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './_layouts/**/*.html',
    './_includes/**/*.html',
    './_posts/**/*.md',
    './*.html',
    './*.md'
  ],
  theme: {
    extend: {
      typography: {
        DEFAULT: {
          css: {
            maxWidth: 'none',
          }
        }
      }
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}
```

### 5.3 Create Tailwind CSS Input File

Create `assets/css/main.css`:

```css
---
---
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Custom styles */
@layer components {
  .btn {
    @apply px-4 py-2 rounded-md font-medium transition-colors duration-200;
  }
  
  .btn-primary {
    @apply bg-blue-600 text-white hover:bg-blue-700;
  }
  
  .btn-secondary {
    @apply bg-gray-200 text-gray-800 hover:bg-gray-300;
  }
}

/* Blog-specific styles */
.post-content h1,
.post-content h2,
.post-content h3,
.post-content h4,
.post-content h5,
.post-content h6 {
  @apply font-bold mb-4 mt-8;
}

.post-content h1 { @apply text-3xl; }
.post-content h2 { @apply text-2xl; }
.post-content h3 { @apply text-xl; }

.post-content p {
  @apply mb-4 leading-relaxed;
}

.post-content ul,
.post-content ol {
  @apply mb-4 pl-6;
}

.post-content li {
  @apply mb-2;
}

.post-content blockquote {
  @apply border-l-4 border-gray-300 pl-4 italic my-4;
}

.post-content code {
  @apply bg-gray-100 px-1 py-0.5 rounded text-sm;
}

.post-content pre {
  @apply bg-gray-100 p-4 rounded-lg overflow-x-auto mb-4;
}
```

## Step 6: Update Package.json Scripts

Add build scripts to `package.json`:

```json
{
  "scripts": {
    "build-css": "postcss assets/css/main.css -o _site/assets/css/main.css",
    "watch-css": "postcss assets/css/main.css -o _site/assets/css/main.css --watch",
    "build": "npm run build-css && jekyll build",
    "serve": "concurrently \"npm run watch-css\" \"jekyll serve --livereload\"",
    "dev": "npm run serve"
  }
}
```

Install concurrently for running multiple commands:

```powershell
npm install -D concurrently
```

## Step 7: Create Custom Layouts

### 7.1 Base Layout (_layouts/default.html)

```html
<!DOCTYPE html>
<html lang="{{ page.lang | default: site.lang | default: 'en' }}">
<head>
  <meta charset="utf-8">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  
  <title>{% if page.title %}{{ page.title | escape }} | {% endif %}{{ site.title | escape }}</title>
  <meta name="description" content="{{ page.excerpt | default: site.description | strip_html | normalize_whitespace | truncate: 160 | escape }}">
  
  <link rel="stylesheet" href="{{ '/assets/css/main.css' | relative_url }}">
  <link rel="canonical" href="{{ page.url | replace:'index.html','' | absolute_url }}">
  
  {% feed_meta %}
  {% seo %}
</head>

<body class="bg-gray-50 text-gray-900">
  <div class="min-h-screen flex flex-col">
    {% include header.html %}
    
    <main class="flex-grow">
      {{ content }}
    </main>
    
    {% include footer.html %}
  </div>
</body>
</html>
```

### 7.2 Post Layout (_layouts/post.html)

```html
---
layout: default
---

<article class="max-w-4xl mx-auto px-4 py-8">
  <header class="mb-8">
    <h1 class="text-4xl font-bold mb-4">{{ page.title }}</h1>
    <div class="flex items-center text-gray-600 mb-4">
      <time datetime="{{ page.date | date_to_xmlschema }}">
        {{ page.date | date: "%B %-d, %Y" }}
      </time>
      {% if page.author %}
        <span class="mx-2">•</span>
        <span>{{ page.author }}</span>
      {% endif %}
    </div>
    {% if page.tags.size > 0 %}
      <div class="flex flex-wrap gap-2">
        {% for tag in page.tags %}
          <span class="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">{{ tag }}</span>
        {% endfor %}
      </div>
    {% endif %}
  </header>

  <div class="prose prose-lg max-w-none post-content">
    {{ content }}
  </div>
</article>
```

### 7.3 Home Layout (_layouts/home.html)

```html
---
layout: default
---

<div class="max-w-6xl mx-auto px-4 py-8">
  <!-- Hero Section -->
  <section class="text-center py-16">
    <h1 class="text-5xl font-bold mb-4">{{ site.title }}</h1>
    <p class="text-xl text-gray-600 mb-8">{{ site.description }}</p>
  </section>

  <!-- Blog Posts -->
  <section>
    <h2 class="text-3xl font-bold mb-8">Latest Posts</h2>
    <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      {% for post in site.posts limit: 6 %}
        <article class="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
          <div class="p-6">
            <h3 class="text-xl font-bold mb-2">
              <a href="{{ post.url | relative_url }}" class="text-gray-900 hover:text-blue-600">
                {{ post.title }}
              </a>
            </h3>
            <p class="text-gray-600 mb-4">{{ post.excerpt | strip_html | truncate: 120 }}</p>
            <div class="flex items-center justify-between">
              <time class="text-sm text-gray-500">{{ post.date | date: "%b %-d, %Y" }}</time>
              <a href="{{ post.url | relative_url }}" class="text-blue-600 hover:text-blue-800 text-sm font-medium">
                Read more →
              </a>
            </div>
          </div>
        </article>
      {% endfor %}
    </div>
  </section>
</div>
```

## Step 8: Create Includes

### 8.1 Header (_includes/header.html)

```html
<header class="bg-white shadow-sm">
  <nav class="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
    <a href="{{ '/' | relative_url }}" class="text-2xl font-bold text-gray-900">
      {{ site.title }}
    </a>
    
    <ul class="flex space-x-6">
      <li><a href="{{ '/' | relative_url }}" class="hover:text-blue-600">Home</a></li>
      <li><a href="{{ '/about/' | relative_url }}" class="hover:text-blue-600">About</a></li>
      <li><a href="{{ '/blog/' | relative_url }}" class="hover:text-blue-600">Blog</a></li>
    </ul>
  </nav>
</header>
```

### 8.2 Footer (_includes/footer.html)

```html
<footer class="bg-gray-800 text-white py-8">
  <div class="max-w-6xl mx-auto px-4 text-center">
    <p>&copy; {{ 'now' | date: "%Y" }} {{ site.title }}. All rights reserved.</p>
    <div class="flex justify-center space-x-4 mt-4">
      {% if site.github_username %}
        <a href="https://github.com/{{ site.github_username }}" class="hover:text-blue-400">GitHub</a>
      {% endif %}
      {% if site.twitter_username %}
        <a href="https://twitter.com/{{ site.twitter_username }}" class="hover:text-blue-400">Twitter</a>
      {% endif %}
    </div>
  </div>
</footer>
```

## Step 9: Update Homepage

Update `index.markdown` to use the home layout:

```markdown
---
layout: home
---
```

## Step 10: Create Your First Blog Post

Create `_posts/2025-10-15-welcome-to-my-blog.md`:

```markdown
---
layout: post
title: "Welcome to My Personal Blog"
date: 2025-10-15 10:00:00 +0000
categories: [introduction, blogging]
tags: [jekyll, tailwind, web-development]
author: Your Name
---

Welcome to my personal blog! This is my first post, and I'm excited to share my thoughts on web development, technology, and life.

## What You Can Expect

In this blog, I'll be covering:

- **Web Development**: Tips, tricks, and tutorials
- **Technology**: Reviews and thoughts on the latest tech
- **Personal Projects**: Behind-the-scenes looks at what I'm building
- **Learning Journey**: My experiences learning new technologies

## Built With Jekyll and Tailwind CSS

This blog is built using:

- **Jekyll** - A static site generator
- **Tailwind CSS** - For modern, responsive styling
- **GitHub Pages** - For hosting (optional)

## Getting Started

To get started with this setup:

1. Clone the repository
2. Install dependencies
3. Run the development server
4. Start writing!

Thank you for visiting, and I hope you find the content useful!
```

## Step 11: Build and Serve Your Site

```powershell
# Install Jekyll dependencies
bundle install

# Build CSS and serve the site with live reload
npm run dev

# Or build for production
npm run build
```

Your site will be available at `http://localhost:4000`

## Step 12: Deploy to GitHub Pages (Optional)

### 12.1 Create GitHub Actions Workflow

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Ruby
      uses: ruby/setup-ruby@v1
      with:
        ruby-version: 3.0
        bundler-cache: true
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '16'
        cache: 'npm'
    
    - name: Install dependencies
      run: |
        bundle install
        npm install
    
    - name: Build site
      run: |
        npm run build-css
        bundle exec jekyll build
    
    - name: Deploy to GitHub Pages
      uses: peaceiris/actions-gh-pages@v3
      if: github.ref == 'refs/heads/main'
      with:
        github_token: ${{ secrets.GITHUB_TOKEN }}
        publish_dir: ./_site
```

### 12.2 Configure Repository Settings

1. Go to your repository settings
2. Navigate to "Pages"
3. Select "Deploy from a branch"
4. Choose "gh-pages" branch

## Step 13: Customization Ideas

### Adding Dark Mode

Add dark mode toggle functionality:

```javascript
// Add to assets/js/theme-toggle.js
document.addEventListener('DOMContentLoaded', function() {
  const themeToggle = document.getElementById('theme-toggle');
  const htmlElement = document.documentElement;
  
  // Check for saved theme preference or default to 'light'
  const currentTheme = localStorage.getItem('theme') || 'light';
  htmlElement.setAttribute('data-theme', currentTheme);
  
  themeToggle.addEventListener('click', function() {
    const currentTheme = htmlElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    htmlElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  });
});
```

### Custom Components

Create reusable components in `_includes/`:

- `_includes/post-card.html` - Reusable post card
- `_includes/newsletter-signup.html` - Newsletter subscription
- `_includes/social-share.html` - Social media sharing buttons

### Performance Optimization

1. **Image Optimization**: Use `jekyll-responsive-image` plugin
2. **Minification**: Add CSS/JS minification
3. **Caching**: Implement service worker for offline support

## Troubleshooting

### Common Issues

1. **Ruby Version Issues**: Use rbenv or RVM to manage Ruby versions
2. **Permission Errors**: Use `gem install --user-install` instead of sudo
3. **Node.js Issues**: Clear npm cache with `npm cache clean --force`
4. **Tailwind Not Updating**: Ensure file paths in `tailwind.config.js` are correct

### Useful Commands

```powershell
# Clean Jekyll cache
bundle exec jekyll clean

# Rebuild everything
rm -rf _site .sass-cache
npm run build

# Update dependencies
bundle update
npm update

# Check for security vulnerabilities
bundle audit
npm audit
```

## Next Steps

1. **Content Strategy**: Plan your blog categories and posting schedule
2. **SEO Optimization**: Add meta descriptions, optimize images
3. **Analytics**: Integrate Google Analytics or similar
4. **Comments**: Add Disqus or similar commenting system
5. **Newsletter**: Set up email subscription
6. **RSS Feed**: Customize the Jekyll feed plugin

## Resources

- [Jekyll Documentation](https://jekyllrb.com/docs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [GitHub Pages Documentation](https://docs.github.com/en/pages)
- [Markdown Guide](https://www.markdownguide.org/)

Happy blogging! 🚀