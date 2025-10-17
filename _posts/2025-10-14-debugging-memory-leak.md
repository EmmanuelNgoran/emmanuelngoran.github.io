---
layout: post
title: "Debugging Adventures: The Case of the Mysterious Memory Leak"
date: 2025-10-14 14:30:00 +0000
categories: [programming, debugging]
tags: [javascript, memory-leak, debugging, problem-solving, performance]
author: Emmanuel Angoran
---

Ever spent hours chasing a bug that turned out to be something ridiculously simple? Well, grab some coffee ☕ because I've got a story for you.

Last week, I was working on a React application when I noticed the browser tab was eating memory like there was no tomorrow. What started as a simple feature addition turned into a 6-hour debugging marathon.

<!--more-->

## The Problem

The application was a dashboard that displayed real-time data. Everything seemed fine during development, but in production, users started complaining about browser crashes after using the app for a while.

Initial symptoms:
- Browser memory usage climbing steadily
- Page becoming unresponsive after 30-60 minutes
- No obvious errors in the console

## The Investigation

### Step 1: Reproduce the Issue
First rule of debugging: if you can't reproduce it, you can't fix it. I opened the app and let it run while monitoring Chrome's Task Manager. Sure enough, memory usage was climbing from 50MB to over 500MB in just 20 minutes.

### Step 2: Memory Profiling
Chrome DevTools became my best friend. Using the Memory tab, I took several heap snapshots and compared them. The culprit? Thousands of event listeners that were piling up.

### Step 3: The Eureka Moment
After diving into the code, I found the issue in a seemingly innocent `useEffect` hook:

```javascript
// The problematic code
useEffect(() => {
  const interval = setInterval(() => {
    fetchData();
  }, 5000);
  
  window.addEventListener('focus', handleWindowFocus);
  
  // 🐛 Missing cleanup!
}, []);
```

Can you spot the bug? No cleanup function meant that every time the component re-rendered, we were adding new event listeners and intervals without removing the old ones.

## The Solution

The fix was embarrassingly simple:

```javascript
// The corrected code
useEffect(() => {
  const interval = setInterval(() => {
    fetchData();
  }, 5000);
  
  const handleFocus = () => handleWindowFocus();
  window.addEventListener('focus', handleFocus);
  
  // ✅ Proper cleanup
  return () => {
    clearInterval(interval);
    window.removeEventListener('focus', handleFocus);
  };
}, []);
```

## Lessons Learned

1. **Always clean up your effects** - This is React 101, but it's easy to forget in complex components
2. **Monitor performance early** - Don't wait for user complaints
3. **Use the right tools** - Chrome DevTools' Memory tab is incredibly powerful
4. **Take breaks** - Sometimes stepping away helps you see the obvious

## Prevention Tips

- Use ESLint rules like `react-hooks/exhaustive-deps`
- Set up performance monitoring in production
- Regular code reviews focusing on cleanup patterns
- Write tests that simulate long-running sessions

Have you had similar debugging adventures? I'd love to hear your war stories in the comments!

*Happy debugging! 🐛→✨*