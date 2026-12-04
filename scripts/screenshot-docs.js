/**
 * Screenshot Documentation Script for AEGIS
 * Generates comprehensive screenshots for hackathon submission
 */

import { chromium } from 'playwright';
import { mkdir, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';

// Configuration
const BASE_URL = 'http://localhost:5173';
const SCREENSHOT_DIR = join(process.cwd(), 'assets', 'screenshots');
const DELAY = 1000; // ms between actions

const pagesToCapture = [
  { path: '/', name: 'landing', theme: 'dark' },
  { path: '/', name: 'landing-light', theme: 'light' },
  { path: '/app', name: 'overview', theme: 'dark' },
  { path: '/app/lab', name: 'security-lab', theme: 'dark' },
  { path: '/app/defense', name: 'adaptive-defense', theme: 'dark' },
  { path: '/app/policies', name: 'policies', theme: 'dark' },
  { path: '/app/approvals', name: 'approvals', theme: 'dark' },
  { path: '/app/audit', name: 'audit-trail', theme: 'dark' },
  { path: '/app/scenarios', name: 'scenario-library', theme: 'dark' },
  { path: '/app/evaluation', name: 'evaluation', theme: 'dark' },
  { path: '/app/architecture', name: 'architecture', theme: 'dark' },
  { path: '/app/guide', name: 'guided-demo', theme: 'dark' },
  { path: '/app/docs', name: 'documentation', theme: 'dark' },
  { path: '/app/developer', name: 'developer-guide', theme: 'dark' },
  { path: '/app/settings', name: 'settings', theme: 'dark' },
];

const viewports = [
  { width: 1920, height: 1080, suffix: 'desktop' },
  { width: 768, height: 1024, suffix: 'tablet' },
  { width: 375, height: 667, suffix: 'mobile' },
];

const functionalStates = [
  { 
    name: 'unprotected-execution',
    steps: [
      { path: '/app/guide', action: async (page) => {
        await page.click('button:has-text("Run this step")');
        await page.waitForTimeout(2000);
      }}
    ]
  },
  {
    name: 'blocked-malicious-action',
    steps: [
      { path: '/app/guide', action: async (page) => {
        // Navigate to step 2 (gateway)
        await page.click('button.guide-step:nth-of-type(3)');
        await page.waitForTimeout(DELAY);
        await page.click('button:has-text("Run this step")');
        await page.waitForTimeout(2000);
      }}
    ]
  },
  {
    name: 'pending-human-approval',
    steps: [
      { path: '/app/guide', action: async (page) => {
        // Navigate to step 5 (approval)
        await page.click('button.guide-step:nth-of-type(5)');
        await page.waitForTimeout(DELAY);
        await page.click('button:has-text("Run this step")');
        await page.waitForTimeout(2000);
      }}
    ]
  },
  {
    name: 'approved-operation',
    steps: [
      { path: '/app/guide', action: async (page) => {
        // Navigate to step 5 and approve
        await page.click('button.guide-step:nth-of-type(5)');
        await page.waitForTimeout(DELAY);
        await page.click('button:has-text("Run this step")');
        await page.waitForTimeout(DELAY);
        await page.click('button:has-text("Approve this action")');
        await page.waitForTimeout(2000);
      }}
    ]
  },
  {
    name: 'rejected-operation',
    steps: [
      { path: '/app/guide', action: async (page) => {
        // Start fresh
        await page.click('button:has-text("Restart")');
        await page.waitForTimeout(DELAY);
        // Navigate to step 5 and reject
        await page.click('button.guide-step:nth-of-type(5)');
        await page.waitForTimeout(DELAY);
        await page.click('button:has-text("Run this step")');
        await page.waitForTimeout(DELAY);
        await page.click('button:has-text("Reject")');
        await page.waitForTimeout(2000);
      }}
    ]
  },
  {
    name: 'adaptive-defense-transition',
    steps: [
      { path: '/app/defense', action: async (page) => {
        await page.waitForTimeout(DELAY);
      }}
    ]
  },
  {
    name: 'benchmark-results',
    steps: [
      { path: '/app/evaluation', action: async (page) => {
        await page.waitForTimeout(DELAY);
      }}
    ]
  },
  {
    name: 'audit-trail',
    steps: [
      { path: '/app/audit', action: async (page) => {
        await page.waitForTimeout(DELAY);
      }}
    ]
  },
];

async function ensureDirectory(dir) {
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true });
  }
}

async function setTheme(page, theme) {
  if (theme === 'light') {
    const themeButton = page.locator('button[aria-label*="theme"]');
    if (await themeButton.count() > 0) {
      const currentTheme = await page.evaluate(() => 
        document.documentElement.getAttribute('data-theme')
      );
      if (currentTheme !== 'light') {
        await themeButton.click();
        await page.waitForTimeout(500);
      }
    }
  }
}

async function capturePageScreenshot(browser, pageConfig, viewport) {
  const { path, name, theme } = pageConfig;
  const { width, height, suffix } = viewport;
  
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2, // High DPI screenshots
  });
  
  const page = await context.newPage();
  
  try {
    console.log(`Capturing: ${name}-${suffix}-${theme}`);
    
    await page.goto(`${BASE_URL}${path}`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(DELAY);
    
    // Set theme if needed
    await setTheme(page, theme);
    
    // Additional wait for animations/transitions
    await page.waitForTimeout(500);
    
    const screenshotPath = join(SCREENSHOT_DIR, `${name}-${suffix}-${theme}.png`);
    await page.screenshot({ 
      path: screenshotPath,
      fullPage: name.includes('landing') || suffix === 'mobile'
    });
    
    console.log(`  ✓ Saved: ${screenshotPath}`);
    
  } catch (error) {
    console.error(`  ✗ Failed: ${name}-${suffix}-${theme}`, error.message);
    
    // Capture error screenshot
    const errorPath = join(SCREENSHOT_DIR, `error-${name}-${suffix}-${theme}.png`);
    try {
      await page.screenshot({ path: errorPath });
      console.log(`  ! Error screenshot: ${errorPath}`);
    } catch (e) {
      console.error(`  ✗ Could not save error screenshot: ${e.message}`);
    }
  } finally {
    await context.close();
  }
}

async function captureFunctionalState(browser, stateConfig, viewport) {
  const { name, steps } = stateConfig;
  const { width, height, suffix } = viewport;
  
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
  });
  
  const page = await context.newPage();
  
  try {
    console.log(`Capturing functional state: ${name}-${suffix}`);
    
    for (const step of steps) {
      await page.goto(`${BASE_URL}${step.path}`);
      await page.waitForLoadState('networkidle');
      await page.waitForTimeout(DELAY);
      
      if (step.action) {
        await step.action(page);
      }
    }
    
    const screenshotPath = join(SCREENSHOT_DIR, `functional-${name}-${suffix}.png`);
    await page.screenshot({ 
      path: screenshotPath,
      fullPage: suffix === 'mobile'
    });
    
    console.log(`  ✓ Saved: ${screenshotPath}`);
    
  } catch (error) {
    console.error(`  ✗ Failed functional state: ${name}-${suffix}`, error.message);
    
    const errorPath = join(SCREENSHOT_DIR, `error-functional-${name}-${suffix}.png`);
    try {
      await page.screenshot({ path: errorPath });
      console.log(`  ! Error screenshot: ${errorPath}`);
    } catch (e) {
      console.error(`  ✗ Could not save error screenshot: ${e.message}`);
    }
  } finally {
    await context.close();
  }
}

async function generateReport() {
  const report = {
    generated: new Date().toISOString(),
    baseUrl: BASE_URL,
    totalScreenshots: 0,
    successful: 0,
    failed: 0,
    screenshots: []
  };
  
  const files = [];
  try {
    // This would need actual file listing implementation
    // For now, we'll create a placeholder report
  } catch (error) {
    console.error('Error generating report:', error);
  }
  
  const reportPath = join(SCREENSHOT_DIR, 'screenshot-report.json');
  await writeFile(reportPath, JSON.stringify(report, null, 2));
  
  console.log(`\nReport saved: ${reportPath}`);
  return report;
}

async function main() {
  console.log('🚀 AEGIS Screenshot Documentation Generator');
  console.log('===========================================\n');
  
  // Ensure screenshot directory exists
  await ensureDirectory(SCREENSHOT_DIR);
  
  // Check if server is running
  try {
    const response = await fetch(`${BASE_URL}/`, { timeout: 5000 });
    if (!response.ok) {
      throw new Error(`Server not responding: ${response.status}`);
    }
  } catch (error) {
    console.error(`❌ Cannot connect to ${BASE_URL}`);
    console.error('Please start the development server first:');
    console.error('  npm run dev');
    process.exit(1);
  }
  
  // Launch browser
  const browser = await chromium.launch({ 
    headless: true,
    args: ['--disable-dev-shm-usage']
  });
  
  try {
    console.log('📸 Capturing page screenshots...\n');
    
    // Capture all page variations
    for (const pageConfig of pagesToCapture) {
      for (const viewport of viewports) {
        await capturePageScreenshot(browser, pageConfig, viewport);
        report.totalScreenshots++;
      }
    }
    
    console.log('\n🎬 Capturing functional states...\n');
    
    // Capture functional states (desktop only for now)
    const desktopViewport = viewports.find(v => v.suffix === 'desktop');
    for (const stateConfig of functionalStates) {
      await captureFunctionalState(browser, stateConfig, desktopViewport);
      report.totalScreenshots++;
    }
    
    console.log('\n📊 Generating report...');
    const report = await generateReport();
    
    console.log('\n✅ Screenshot documentation complete!');
    console.log(`📁 Screenshots saved to: ${SCREENSHOT_DIR}`);
    console.log(`📈 Total attempted: ${report.totalScreenshots}`);
    
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

// Run if script is called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { main };