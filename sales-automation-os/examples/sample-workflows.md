# Sample Workflows — Sales Automation OS

## Quick Reference

Open Claude Code in this directory and use natural language. Here are examples of what you can do.

---

## Research

```
Research Datadog for me
```

```
What's the latest news on Figma?
```

```
Give me competitive intel on Notion vs Coda
```

```
Build me an account plan for Linear
```

---

## Post-Call Processing

```
Process my call transcript:
[paste your transcript here]
```

```
I just had a discovery call with Sarah Chen, VP Engineering at Ramp.
Here's what happened: [paste notes or transcript]
```

```
Extract MEDDICC evidence from my last call with Stripe
```

---

## Forecasting

```
Generate my weekly forecast
```

```
What happened in my territory this week?
```

```
Which accounts need attention?
```

```
Show me my pipeline health
```

---

## Outbound Prospecting

```
Draft a cold outbound sequence for the CTO at Figma
```

```
Write an intro email to the VP of Finance at Ramp about usage-based billing
```

```
Create a LinkedIn connection request for the Head of Platform at Notion
```

---

## Content Creation

```
Create a value prop for Datadog's engineering leadership
```

```
Build me a competitive battle card: us vs [competitor]
```

```
Draft an executive brief for the CFO at Linear
```

```
Create a business case for Notion's migration to our platform
```

---

## Multi-Agent Playbooks

```
Onboard me on a new account: Vercel
```
→ Chains: Research Agent → Content Agent → Outbound Agent

```
Help me prepare for my QBR next week
```
→ Chains: Forecast Agent → Research Agent (top accounts) → Content Agent

```
This deal with Ramp is stuck. Help me move it forward.
```
→ Chains: Research Agent → Post-Call review → Content Agent

```
Help me prioritize my territory for next quarter
```
→ Chains: Forecast Agent (all accounts) → Research Agent (signals) → Recommendations

---

## Direct Data Queries

```
Show me all my Tier 1 accounts
```

```
Which accounts have a health score below 50?
```

```
Who are my champions across the territory?
```

```
What's my total pipeline value?
```
