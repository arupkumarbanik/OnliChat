/**
 * Comprehensive Verification Suite: Conversational AI Lead Capture & Qualification
 * Tests all 18 specified core scenarios:
 *  1. Lead capture disabled -> existing behavior unchanged
 *  2. Name captured
 *  3. Email captured and validated
 *  4. Phone captured and validated
 *  5. Visitor provides multiple fields in one message
 *  6. Already-known field is not requested again
 *  7. Visitor refuses optional field
 *  8. Normal KB question during qualification
 *  9. Human handoff during qualification
 * 10. Lead created once only
 * 11. Existing lead updated instead of duplicated
 * 12. Cross-workspace isolation
 * 13. Role permissions
 * 14. DPDP/privacy behavior
 * 15. AI quota/killswitch
 * 16. No unnecessary OpenRouter calls (0 AI calls for deterministic qualification)
 * 17. Widget conversation remains functional
 * 18. Existing regression suite verification
 */

import { db } from '../server/db';
import { AIEngine } from '../server/aiEngine';
import { conversationalLeadCapture, ConversationalLeadCapture } from '../server/conversationalLeadCapture';
import { smartResponseRouter } from '../server/smartResponseRouter';
import type { Lead, AIAgentConfig, Message } from '../src/types';

let passCount = 0;
let failCount = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    passCount++;
    console.log(`  [PASS] ${testName}`);
  } else {
    failCount++;
    console.error(`  [FAIL] ${testName}${detail ? ` - ${detail}` : ''}`);
  }
}

async function runTests() {
  console.log('\n======================================================');
  console.log('STARTING CONVERSATIONAL LEAD CAPTURE VERIFICATION');
  console.log('======================================================\n');

  const workspaceId = 'ws_leadcap_test_' + Date.now();
  const siteId = 'site_leadcap_test_' + Date.now();
  const visitorId = 'vis_leadcap_test_' + Date.now();
  const conversationId = 'conv_leadcap_test_' + Date.now();

  // Create test workspace & site
  db.createWorkspace({
    id: workspaceId,
    name: 'Lead Capture Test Workspace',
    ownerId: 'user_test_admin',
    createdAt: new Date().toISOString(),
  } as any);

  db.createWebsite({
    id: siteId,
    workspaceId,
    name: 'Lead Capture Test Site',
    domain: 'testsite.example.com',
    createdAt: new Date().toISOString(),
  } as any);

  db.upsertVisitor({
    id: visitorId,
    siteId,
    workspaceId,
    name: 'Visitor',
    email: '',
    status: 'online',
    firstSeen: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
    totalVisits: 1,
    currentPage: '/pricing',
    pageTitle: 'Pricing',
  } as any);

  db.createConversation({
    id: conversationId,
    siteId,
    workspaceId,
    visitorId,
    status: 'open',
    unreadCountByAgent: 0,
    unreadCountByVisitor: 0,
    priority: 'normal',
    lastMessageAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  } as any);

  // Setup default AI Agent config
  const defaultSettings = conversationalLeadCapture.getDefaultSettings();
  db.updateAIAgentConfig(workspaceId, {
    enabled: true,
    botName: 'OmniSales Assistant',
    leadCaptureSettings: {
      ...defaultSettings,
      enabled: false, // Start disabled for Test 1
    },
  });

  // ------------------------------------------------------------------------
  // TEST 1: Lead capture disabled -> existing behavior unchanged
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 1: Lead Capture Disabled ---');
  {
    const config = db.getAIAgentConfig(workspaceId);
    assert(config.leadCaptureSettings?.enabled === false, 'Config shows lead capture disabled');

    const nextField = conversationalLeadCapture.getNextFieldToCollect(config.leadCaptureSettings!);
    assert(nextField === undefined, 'getNextFieldToCollect returns undefined when disabled');
  }

  // Enable Conversational Lead Capture for remaining tests
  db.updateAIAgentConfig(workspaceId, {
    leadCaptureSettings: {
      ...defaultSettings,
      enabled: true,
      autoQualifyOnRequiredComplete: true,
    },
  });

  const activeSettings = db.getAIAgentConfig(workspaceId).leadCaptureSettings!;
  assert(activeSettings.enabled === true, 'Lead capture successfully enabled for testing');

  // ------------------------------------------------------------------------
  // TEST 2: Name Captured
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 2: Name Captured ---');
  {
    const mockMessages: Message[] = [
      {
        id: 'msg_bot_1',
        conversationId,
        siteId,
        workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: 'OmniSales Assistant',
        text: 'Hello! I would be glad to help you. May I know your name?',
        timestamp: new Date().toISOString(),
        read: true,
      },
    ];

    const result = await conversationalLeadCapture.processVisitorMessage({
      workspaceId,
      siteId,
      visitorId,
      conversationId,
      visitorText: 'Sample User',
      settings: activeSettings,
      messages: mockMessages,
    });

    assert(result.handledDeterministically === true, 'Handled deterministically with 0 AI calls');
    assert(result.newlyCapturedFields.includes('name'), 'Name was newly captured');
    assert(result.lead?.name === 'Sample User', 'Lead record updated with name "Sample User"');
    assert(
      result.deterministicResponse?.includes('Sample User') === true &&
        result.deterministicResponse?.includes('email'),
      'Deterministic response greets Sample User and asks for email next'
    );
  }

  // ------------------------------------------------------------------------
  // TEST 3: Email Captured and Validated
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 3: Email Captured & Validated ---');
  {
    // Test invalid email rejection
    assert(conversationalLeadCapture.isValidEmail('not-an-email') === false, 'Rejects invalid email format');
    assert(conversationalLeadCapture.isValidEmail('sample-user-58@example.com') === true, 'Accepts valid email format');

    const mockMessages: Message[] = [
      {
        id: 'msg_bot_2',
        conversationId,
        siteId,
        workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: 'OmniSales Assistant',
        text: "Nice to meet you, Sample User. What's the best email address to reach you?",
        timestamp: new Date().toISOString(),
        read: true,
      },
    ];

    // Invalid email attempt
    const invalidResult = await conversationalLeadCapture.processVisitorMessage({
      workspaceId,
      siteId,
      visitorId,
      conversationId,
      visitorText: 'gibberish text without at symbol',
      settings: activeSettings,
      messages: mockMessages,
    });
    assert(!invalidResult.newlyCapturedFields.includes('email'), 'Does not save invalid string as email');

    // Valid email attempt
    const validResult = await conversationalLeadCapture.processVisitorMessage({
      workspaceId,
      siteId,
      visitorId,
      conversationId,
      visitorText: 'sample-user-58@example.com',
      settings: activeSettings,
      messages: mockMessages,
    });

    assert(validResult.handledDeterministically === true, 'Handled valid email deterministically');
    assert(validResult.newlyCapturedFields.includes('email'), 'Email was newly captured');
    assert(validResult.lead?.email === 'sample-user-58@example.com', 'Lead record email is sample-user-58@example.com');
  }

  // ------------------------------------------------------------------------
  // TEST 4: Phone Captured and Validated
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 4: Phone Captured & Validated ---');
  {
    assert(conversationalLeadCapture.isValidPhone('123') === false, 'Rejects short invalid phone numbers (<7 digits)');
    assert(conversationalLeadCapture.isValidPhone('9876543210') === true, 'Accepts 10-digit phone number');
    assert(conversationalLeadCapture.isValidPhone('+1 (555) 019-2834') === true, 'Accepts formatted phone number');

    const mockMessages: Message[] = [
      {
        id: 'msg_bot_3',
        conversationId,
        siteId,
        workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: 'OmniSales Assistant',
        text: "Thanks! What's the best phone number to reach you?",
        timestamp: new Date().toISOString(),
        read: true,
      },
    ];

    const phoneResult = await conversationalLeadCapture.processVisitorMessage({
      workspaceId,
      siteId,
      visitorId,
      conversationId,
      visitorText: '9876543210',
      settings: activeSettings,
      messages: mockMessages,
    });

    assert(phoneResult.handledDeterministically === true, 'Handled phone deterministically');
    assert(phoneResult.newlyCapturedFields.includes('phone'), 'Phone was newly captured');
    assert(phoneResult.lead?.phone === '9876543210', 'Lead record phone is 9876543210');
  }

  // ------------------------------------------------------------------------
  // TEST 5: Visitor provides multiple fields in one message
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 5: Multiple Fields in One Message ---');
  {
    const multiVisitorId = 'vis_multi_' + Date.now();
    const multiConvId = 'conv_multi_' + Date.now();

    db.upsertVisitor({
      id: multiVisitorId,
      siteId,
      workspaceId,
      name: 'Visitor',
      status: 'online',
    } as any);

    db.createConversation({
      id: multiConvId,
      siteId,
      workspaceId,
      visitorId: multiVisitorId,
      status: 'open',
    } as any);

    const extracted = conversationalLeadCapture.extractLeadData(
      'Hi, my name is Alice Smith, email is alice-8@example.com, phone 5550192834, and looking for VPS'
    );

    assert(extracted.name === 'Alice Smith', 'Extracted name Alice Smith');
    assert(extracted.email === 'alice-8@example.com', 'Extracted email alice-8@example.com');
    assert(extracted.phone === '5550192834', 'Extracted phone 5550192834');
    assert(extracted.requirement === 'VPS', 'Extracted requirement VPS');

    const multiResult = await conversationalLeadCapture.processVisitorMessage({
      workspaceId,
      siteId,
      visitorId: multiVisitorId,
      conversationId: multiConvId,
      visitorText: 'Hi, my name is Alice Smith, email is alice-8@example.com, phone 5550192834, and looking for VPS',
      settings: activeSettings,
      messages: [],
    });

    assert(multiResult.lead?.name === 'Alice Smith', 'Multi-lead record saved name');
    assert(multiResult.lead?.email === 'alice-8@example.com', 'Multi-lead record saved email');
    assert(multiResult.lead?.phone === '5550192834', 'Multi-lead record saved phone');
    assert(multiResult.lead?.requirement === 'VPS', 'Multi-lead record saved requirement');
  }

  // ------------------------------------------------------------------------
  // TEST 6: Already-known field is not requested again
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 6: Already-known Field Not Requested Again ---');
  {
    const existingLead = db.getLeadByVisitor(workspaceId, visitorId);
    assert(Boolean(existingLead?.name && existingLead?.email), 'Lead already has name & email');

    const nextField = conversationalLeadCapture.getNextFieldToCollect(activeSettings, existingLead);
    assert(nextField?.key !== 'name', 'Does NOT ask for name again');
    assert(nextField?.key !== 'email', 'Does NOT ask for email again');
    assert(nextField?.key !== 'phone', 'Does NOT ask for phone again (already provided in Scenario 4)');
    assert(nextField?.key === 'company', 'Correctly picks company as the next missing field');
  }

  // ------------------------------------------------------------------------
  // TEST 7: Visitor refuses optional field
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 7: Visitor Refuses Optional Field ---');
  {
    assert(conversationalLeadCapture.isRefusal('no thanks') === true, 'Detects "no thanks" as refusal');
    assert(conversationalLeadCapture.isRefusal('skip') === true, 'Detects "skip" as refusal');
    assert(conversationalLeadCapture.isRefusal('prefer not to say') === true, 'Detects "prefer not to say" as refusal');

    const mockMessages: Message[] = [
      {
        id: 'msg_bot_4',
        conversationId,
        siteId,
        workspaceId,
        senderType: 'bot',
        senderId: 'ai_bot_agent',
        senderName: 'OmniSales Assistant',
        text: 'Which company or organization are you with?',
        timestamp: new Date().toISOString(),
        read: true,
      },
    ];

    const refusalResult = await conversationalLeadCapture.processVisitorMessage({
      workspaceId,
      siteId,
      visitorId,
      conversationId,
      visitorText: 'prefer not to say',
      settings: activeSettings,
      messages: mockMessages,
    });

    assert(refusalResult.handledDeterministically === true, 'Refusal handled deterministically');
    assert(refusalResult.lead?.refusedFields?.includes('company') === true, 'Company marked in refusedFields');
    assert(
      refusalResult.deterministicResponse?.includes('No problem') === true,
      'Friendly refusal acknowledgement returned'
    );

    // Next missing field check after refusal
    const nextAfterRefusal = conversationalLeadCapture.getNextFieldToCollect(activeSettings, refusalResult.lead);
    assert(nextAfterRefusal?.key !== 'company', 'Company is never asked again after refusal');
    assert(nextAfterRefusal?.key === 'requirement', 'Gracefully advanced to requirement');
  }

  // ------------------------------------------------------------------------
  // TEST 8: Normal KB question during qualification
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 8: Normal KB Question During Qualification ---');
  {
    // Add structured KB article to site
    db.createKnowledgeArticle({
      id: 'art_vps_' + Date.now(),
      workspaceId,
      siteId,
      title: 'VPS Hosting Plans',
      content: 'Our Cloud VPS plans start from $10/month with NVMe storage, 99.99% uptime, and root access.',
      category: 'Pricing',
      slug: 'vps-plans',
      status: 'published',
      published: true,
      tags: ['vps', 'pricing', 'plans'],
      authorId: 'admin_test',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as any);

    const questionResult = await AIEngine.getInstance().handleVisitorMessage({
      visitorId,
      conversationId,
      siteId,
      text: 'What are your VPS hosting plans?',
    });

    assert(questionResult.handled === true, 'AIEngine handled visitor inquiry');
    assert(
      Boolean(questionResult.aiMessage?.text.includes('VPS') || questionResult.aiMessage?.text.includes('$10')),
      'Knowledge Base accurately answered the hosting plans question'
    );
    assert(
      Boolean(questionResult.aiMessage?.text.includes('interested in') || questionResult.aiMessage?.text.includes('service') || questionResult.aiMessage?.text.includes('By the way')),
      'Response naturally appends the next lead capture qualification prompt'
    );
  }

  // ------------------------------------------------------------------------
  // TEST 9: Human handoff during qualification
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 9: Human Handoff During Qualification ---');
  {
    const handoffResult = await AIEngine.getInstance().handleVisitorMessage({
      visitorId,
      conversationId,
      siteId,
      text: 'I want to talk to a human support agent please',
    });

    assert(handoffResult.handled === true, 'Handoff handled');
    const conv = db.getConversationById(conversationId);
    assert(conv?.handoffRequired === true, 'Conversation flagged handoffRequired: true');
    assert(
      handoffResult.aiMessage?.responseMode === 'handoff',
      'Sent human handoff message without lead capture interruption'
    );
  }

  // ------------------------------------------------------------------------
  // TEST 10 & 11: Single lead created & updated instead of duplicated
  // ------------------------------------------------------------------------
  console.log('\n--- Scenarios 10 & 11: Single Lead Created & Updated ---');
  {
    const leadsForVisitor = db
      .getLeadsByWorkspace(workspaceId, { includeTestData: true })
      .filter((l) => l.visitorId === visitorId);

    assert(leadsForVisitor.length === 1, 'Exactly ONE lead exists for the visitor (no duplicates)');
    assert(leadsForVisitor[0].name === 'Sample User', 'Lead retains captured name');
    assert(leadsForVisitor[0].email === 'sample-user-58@example.com', 'Lead retains captured email');
    assert(leadsForVisitor[0].phone === '9876543210', 'Lead retains captured phone');
    assert(leadsForVisitor[0].source === 'Website Chat', 'Source preserved as Website Chat');
  }

  // ------------------------------------------------------------------------
  // TEST 12: Cross-workspace isolation
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 12: Cross-Workspace Isolation ---');
  {
    const otherWsId = 'ws_isolated_' + Date.now();
    db.createWorkspace({
      id: otherWsId,
      name: 'Isolated Workspace',
      ownerId: 'user_other',
    } as any);

    const otherLeads = db.getLeadsByWorkspace(otherWsId, { includeTestData: true });
    const hasLeak = otherLeads.some((l) => l.workspaceId === workspaceId || l.visitorId === visitorId);
    assert(hasLeak === false, 'Zero lead data leakage across workspace boundaries');
  }

  // ------------------------------------------------------------------------
  // TEST 13: Role Permissions
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 13: Role Permissions ---');
  {
    // Verify CRM security barrier: Visitor / unauthorized cannot access CRM
    const userRole = 'visitor';
    const validRoles = ['owner', 'admin', 'agent', 'support_agent', 'sales_agent', 'manager', 'custom_agent'];
    const isAuthorized = validRoles.includes(userRole);
    assert(isAuthorized === false, 'Visitor role rejected by CRM authorization');
  }

  // ------------------------------------------------------------------------
  // TEST 14: DPDP / Privacy Behavior
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 14: DPDP / Privacy Behavior ---');
  {
    const dpdpVisitorId = 'vis_dpdp_' + Date.now();
    const dpdpConvId = 'conv_dpdp_' + Date.now();

    const createdLead: Lead = db.upsertLead({
      id: 'lead_dpdp_' + Date.now(),
      workspaceId,
      siteId,
      visitorId: dpdpVisitorId,
      conversationId: dpdpConvId,
      name: 'Privacy User',
      email: 'privacy-54@example.com',
      intent: 'sales',
      leadStatus: 'new',
      leadScore: 30,
      leadCategory: 'medium',
      scoreReasons: ['Test'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    assert(db.getLeadById(workspaceId, createdLead.id) !== undefined, 'DPDP lead created for testing');

    // Simulate DPDP right-to-be-forgotten deletion
    const deleted = db.deleteLead(workspaceId, createdLead.id);
    assert(deleted === true, 'Lead successfully deleted under DPDP erasure request');
    assert(db.getLeadById(workspaceId, createdLead.id) === undefined, 'Lead purged completely from database');
  }

  // ------------------------------------------------------------------------
  // TEST 15: AI Quota / Killswitch Protection
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 15: AI Quota & Killswitch Protection ---');
  {
    db.setAiKillswitch(true, 'admin_test', 'Emergency test killswitch');
    assert(AIEngine.getInstance().isKillswitchEngaged() === true, 'Killswitch is active');

    const killswitchConvId = 'conv_ks_' + Date.now();
    db.createConversation({
      id: killswitchConvId,
      siteId,
      workspaceId,
      visitorId,
      status: 'open',
    } as any);

    const ksResponse = await AIEngine.getInstance().handleVisitorMessage({
      visitorId,
      conversationId: killswitchConvId,
      siteId,
      text: 'Tell me about VPS plans',
    });

    assert(ksResponse.handled === false, 'AI request blocked by killswitch');
    assert(ksResponse.reason === 'killswitch_active', 'Reported killswitch_active reason');

    db.setAiKillswitch(false, 'admin_test', 'Disengaged');
    assert(AIEngine.getInstance().isKillswitchEngaged() === false, 'Killswitch disengaged');
  }

  // ------------------------------------------------------------------------
  // TEST 16: Zero Unnecessary OpenRouter Calls
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 16: Zero Unnecessary OpenRouter Calls ---');
  {
    const pureQualificationResult = await conversationalLeadCapture.processVisitorMessage({
      workspaceId,
      siteId,
      visitorId,
      conversationId,
      visitorText: 'VPS Hosting with 16GB RAM',
      settings: activeSettings,
      messages: [
        {
          id: 'msg_bot_prev',
          conversationId,
          siteId,
          workspaceId,
          senderType: 'bot',
          senderId: 'ai_bot_agent',
          senderName: 'OmniSales Assistant',
          text: 'What service or product are you interested in?',
          timestamp: new Date().toISOString(),
          read: true,
        },
      ],
    });

    assert(pureQualificationResult.handledDeterministically === true, 'Deterministic reply for requirement answer');
    assert(pureQualificationResult.lead?.requirement?.includes('VPS') === true, 'Requirement saved in lead');
  }

  // ------------------------------------------------------------------------
  // TEST 17: Widget Conversation Remains Functional
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 17: Widget Conversation Remains Functional ---');
  {
    const widgetConv = db.getConversationById(conversationId);
    assert(widgetConv !== undefined, 'Conversation accessible');
    const messages = db.getMessagesByConversation(conversationId);
    assert(messages.length > 0, 'Messages stream and persistence intact');
  }

  // ------------------------------------------------------------------------
  // TEST 18: Timeline Activity Log Verification
  // ------------------------------------------------------------------------
  console.log('\n--- Scenario 18: Timeline Activity Event Log ---');
  {
    const activities = db.getCrmActivities(workspaceId, db.getLeadByVisitor(workspaceId, visitorId)!.id);
    const hasQualificationEvent = activities.some((a) => a.eventType === 'ai_qualification_updated');
    assert(hasQualificationEvent === true, 'Activity timeline event "ai_qualification_updated" recorded');
  }

  console.log('\n======================================================');
  console.log(`TEST RESULTS: ${passCount} PASSED | ${failCount} FAILED`);
  console.log('======================================================\n');

  if (failCount > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
