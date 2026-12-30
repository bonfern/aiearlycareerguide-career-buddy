import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  buildSnapshotV2,
  isSnapshotV2,
  localRoleGuidance,
  validRoleGuidance
} from '../api/_lib/free-snapshot-content.js';

const service=fs.readFileSync(new URL('../api/service.js',import.meta.url),'utf8');
const rootService=fs.readFileSync(new URL('../service.js',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('../style.css',import.meta.url),'utf8');
const pkg=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url),'utf8'));

function profile(targetGoalRole,currentRole='Operations Manager'){
  return {
    careerStage:'Experienced Professional',
    employmentStatus:'Employed',
    currentRole,
    targetGoalRole,
    targetRole:targetGoalRole,
    careerPriorities:['Career progression'],
    personalStrengths:['Problem-solving','Leading and motivating others'],
    careerBarriers:['Limited time for learning'],
    learningTime:'1-3 hours',
    interestFields:['Operations & Supply Chain','Data & Analytics'],
    existingSkills:'Process mapping and stakeholder management'
  };
}

test('local fallback always creates a structurally valid free snapshot',()=>{
  for(const candidate of [
    profile('Data Analyst'),
    profile('VP Process Excellence','Head of Shared Services'),
    profile('Still exploring','Customer Service Manager')
  ]){
    const guidance=localRoleGuidance(candidate);
    assert.equal(validRoleGuidance(guidance),true,candidate.targetGoalRole);
    assert.equal(isSnapshotV2(buildSnapshotV2(candidate,guidance,null)),true,candidate.targetGoalRole);
  }
});

test('free snapshots have no global, network or per-day quota in the active API',()=>{
  for(const removed of [
    'FREE_REPORT_DAILY_LIMIT',
    'GUEST_REPORTS_PER_IP_DAY',
    'GUEST_STARTS_PER_IP_DAY',
    'buddyPreviewLimits',
    'buddyGuestReportLimitsV1',
    'buddyGuestNetworkLimitsV1'
  ])assert.equal(service.includes(removed),false,removed);
  assert.match(service,/const enforceBrowserLimit=\(\)=>process\.env\.ENFORCE_FREE_BROWSER_LIMIT!==\'0\'/);
  assert.match(service,/const FREE_BROWSER_COLLECTION='buddyFreeBrowserClaimsV2'/);
  assert.match(service,/source:'guest-start'/);
  assert.match(service,/tx\.create\(claimRef,\{ownerId:id,claimedAt:t,source:'guest-start'\}\)/);
});

test('free generation is bounded and falls back locally instead of timing out',()=>{
  assert.match(service,/localRoleGuidance\(start\.profile\)/);
  assert.match(service,/\],1200,12000\)/);
  assert.match(service,/\],800,10000\)/);
  assert.match(service,/FREE_SNAPSHOT_PERSONAL_AI==='0'/);
  assert.match(service,/const localSnapshotMode=!hit\|\|roleFallback\|\|cachedData\?\.source==='local'/);
  assert.match(service,/A cache miss has already used the single bounded AI opportunity/);
  assert.match(service,/until:now\(\)\+45000/);
  assert.match(service,/cachedData\?\.version===FREE_SNAPSHOT_VERSION/);
  assert.match(app,/timeoutMs:35000/);
  assert.match(app,/async function recoverFreeSnapshot\(\)/);
  assert.match(app,/Your snapshot was completed and safely restored/);
});

test('one-browser identity and guest recovery are enabled for a clean test generation',()=>{
  assert.match(app,/cb-free-browser-id-v2/);
  assert.match(service,/const GUEST_COOKIE='buddy_guest_v2'/);
  assert.match(service,/const GUEST_COLLECTION='buddyGuestSessionsV2'/);
  assert.match(service,/Your existing free assessment was restored in this browser/);
  assert.match(app,/classList\.toggle\('hidden',Boolean\(state\?\.guest\)\)/);
});

test('desktop and mobile visual polish is present and cache-busted',()=>{
  assert.match(html,/style\.css\?v=5\.33\.0/);
  assert.match(html,/app\.js\?v=5\.33\.0/);
  assert.match(html,/browser-limit-note/);
  assert.match(html,/One free assessment is available per browser/);
  assert.match(css,/V5\.33 - reliability release visual polish/);
  assert.match(css,/@media\(min-width:881px\)/);
  assert.match(css,/@media\(max-width:600px\)/);
  assert.match(css,/text-transform:none/);
  assert.match(css,/\.footer-note\{/);
});

test('root deployment copy matches the active API and reset tooling is guarded',()=>{
  assert.equal(rootService,service);
  assert.equal(pkg.version,'0.5.33.0');
  assert.equal(pkg.scripts['reset:free-test-logs'],'node tools/reset-free-test-logs.mjs');
  const reset=fs.readFileSync(new URL('../tools/reset-free-test-logs.mjs',import.meta.url),'utf8');
  assert.match(reset,/CONFIRM_FREE_TEST_LOG_RESET/);
  assert.match(reset,/Paid and verified-user records were not touched/);
  assert.doesNotMatch(reset,/buddyLivePayments/);
  assert.doesNotMatch(reset,/buddyLiveEmailSessions/);
});
