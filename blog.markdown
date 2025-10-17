---
layout: default
title: Blog
permalink: /blog/
---

<div class="max-w-6xl mx-auto px-4 py-12">
  <!-- Header Section -->
  <div class="text-center mb-16">
    <h1 class="text-5xl font-bold text-gray-900 mb-6">Blog Posts</h1>
    <p class="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
      Welcome to my blog! Here you'll find my thoughts on data science, web development, 
      programming insights, and personal experiences in the tech world. Join me on this journey 
      of continuous learning and discovery.
    </p>
  </div>

  <!-- Stats Section -->
  <div class="grid md:grid-cols-3 gap-6 mb-16">
    <div class="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200 text-center">
      <div class="text-3xl font-bold text-blue-900 mb-2">{{ site.posts | size }}</div>
      <div class="text-blue-700 font-medium">Total Posts</div>
    </div>
    <div class="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200 text-center">
      <div class="text-3xl font-bold text-green-900 mb-2">
        {% assign categories = site.posts | map: 'categories' | join: ',' | split: ',' | uniq | size %}
        {{ categories }}
      </div>
      <div class="text-green-700 font-medium">Categories</div>
    </div>
    <div class="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200 text-center">
      <div class="text-3xl font-bold text-purple-900 mb-2">
        {% assign words = site.posts | map: 'content' | join: ' ' | number_of_words %}
        {% assign avg_words = words | divided_by: site.posts.size %}
        {{ avg_words }}
      </div>
      <div class="text-purple-700 font-medium">Avg Words/Post</div>
    </div>
  </div>

  <!-- Search and Filter Section -->
  <div class="mb-12">
    <div class="bg-white rounded-xl shadow-lg p-8 border border-gray-100">
      <div class="flex flex-col md:flex-row gap-4">
        <div class="flex-1">
          <label for="search" class="block text-sm font-medium text-gray-700 mb-2">Search Posts</label>
          <input type="text" id="search" placeholder="Search by title, content, or tags..." 
                 class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
        </div>
        <div class="md:w-64">
          <label for="category-filter" class="block text-sm font-medium text-gray-700 mb-2">Filter by Category</label>
          <select id="category-filter" class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent">
            <option value="">All Categories</option>
            {% assign all_categories = site.posts | map: 'categories' | join: ',' | split: ',' | uniq | sort %}
            {% for category in all_categories %}
              {% unless category == '' %}
                <option value="{{ category }}">{{ category | capitalize }}</option>
              {% endunless %}
            {% endfor %}
          </select>
        </div>
      </div>
    </div>
  </div>

  <!-- Blog Posts Grid -->
  <div class="grid gap-8" id="posts-container">
    {% assign sorted_posts = site.posts | sort: 'date' | reverse %}
    {% for post in sorted_posts %}
      <article class="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100 hover:shadow-xl transition-shadow duration-300 post-item" 
               data-categories="{% for category in post.categories %}{{ category | downcase }} {% endfor %}"
               data-title="{{ post.title | downcase }}"
               data-content="{{ post.content | strip_html | downcase | truncate: 200 }}"
               data-tags="{% for tag in post.tags %}{{ tag | downcase }} {% endfor %}">
        
        <div class="md:flex">
          <!-- Post Image/Icon -->
          <div class="md:w-64 bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
            <div class="text-white p-8 text-center">
              {% if post.categories contains 'programming' or post.categories contains 'development' %}
                <div class="text-4xl mb-4">💻</div>
              {% elsif post.categories contains 'data-science' or post.categories contains 'analytics' %}
                <div class="text-4xl mb-4">📊</div>
              {% elsif post.categories contains 'personal' or post.categories contains 'life' %}
                <div class="text-4xl mb-4">✨</div>
              {% elsif post.categories contains 'tutorial' or post.categories contains 'learning' %}
                <div class="text-4xl mb-4">📚</div>
              {% else %}
                <div class="text-4xl mb-4">📝</div>
              {% endif %}
              <div class="text-sm font-medium opacity-90">
                {{ post.date | date: "%b %d, %Y" }}
              </div>
            </div>
          </div>

          <!-- Post Content -->
          <div class="flex-1 p-8">
            <div class="flex flex-wrap gap-2 mb-4">
              {% for category in post.categories %}
                <span class="bg-blue-100 text-blue-800 text-xs px-3 py-1 rounded-full font-medium">
                  {{ category | capitalize }}
                </span>
              {% endfor %}
            </div>

            <h2 class="text-2xl font-bold text-gray-900 mb-3 hover:text-blue-600 transition-colors">
              <a href="{{ post.url | relative_url }}">{{ post.title }}</a>
            </h2>

            <p class="text-gray-600 leading-relaxed mb-4">
              {{ post.content | strip_html | truncate: 200 }}
            </p>

            <div class="flex items-center justify-between">
              <div class="flex items-center text-sm text-gray-500">
                <svg class="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                {% assign words = post.content | number_of_words %}
                {{ words | divided_by: 200 | plus: 1 }} min read
              </div>

              <a href="{{ post.url | relative_url }}" 
                 class="inline-flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium">
                Read More
                <svg class="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 8l4 4m0 0l-4 4m4-4H3"></path>
                </svg>
              </a>
            </div>

            <!-- Tags -->
            {% if post.tags.size > 0 %}
              <div class="mt-4 pt-4 border-t border-gray-100">
                <div class="flex flex-wrap gap-2">
                  {% for tag in post.tags %}
                    <span class="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded font-medium">
                      #{{ tag }}
                    </span>
                  {% endfor %}
                </div>
              </div>
            {% endif %}
          </div>
        </div>
      </article>
    {% endfor %}
  </div>

  <!-- No Results Message -->
  <div id="no-results" class="hidden text-center py-16">
    <div class="text-6xl mb-4">🔍</div>
    <h3 class="text-2xl font-bold text-gray-900 mb-2">No posts found</h3>
    <p class="text-gray-600">Try adjusting your search or filter criteria.</p>
  </div>

  <!-- Newsletter Signup -->
  <div class="mt-20 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl text-white p-12 text-center">
    <h2 class="text-3xl font-bold mb-4">Stay Updated</h2>
    <p class="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
      Get notified when I publish new posts about data science, web development, and programming insights.
    </p>
    <div class="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
      <input type="email" placeholder="Enter your email" 
             class="flex-1 px-4 py-3 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-white">
      <button class="bg-white text-blue-600 px-6 py-3 rounded-lg font-medium hover:bg-gray-100 transition-colors">
        Subscribe
      </button>
    </div>
  </div>
</div>

<!-- Search and Filter JavaScript -->
<script>
document.addEventListener('DOMContentLoaded', function() {
  const searchInput = document.getElementById('search');
  const categoryFilter = document.getElementById('category-filter');
  const postsContainer = document.getElementById('posts-container');
  const noResults = document.getElementById('no-results');
  const posts = document.querySelectorAll('.post-item');

  function filterPosts() {
    const searchTerm = searchInput.value.toLowerCase();
    const selectedCategory = categoryFilter.value.toLowerCase();
    let visibleCount = 0;

    posts.forEach(post => {
      const title = post.dataset.title;
      const content = post.dataset.content;
      const categories = post.dataset.categories;
      const tags = post.dataset.tags;
      
      const matchesSearch = !searchTerm || 
        title.includes(searchTerm) || 
        content.includes(searchTerm) || 
        tags.includes(searchTerm);
      
      const matchesCategory = !selectedCategory || 
        categories.includes(selectedCategory);

      if (matchesSearch && matchesCategory) {
        post.style.display = 'block';
        visibleCount++;
      } else {
        post.style.display = 'none';
      }
    });

    // Show/hide no results message
    if (visibleCount === 0) {
      noResults.classList.remove('hidden');
      postsContainer.style.display = 'none';
    } else {
      noResults.classList.add('hidden');
      postsContainer.style.display = 'grid';
    }
  }

  searchInput.addEventListener('input', filterPosts);
  categoryFilter.addEventListener('change', filterPosts);
});
</script>