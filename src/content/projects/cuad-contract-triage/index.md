---
title: CUAD Contract Triage
summary: A pipeline that finds the risky clauses in commercial contracts, scores them Low, Medium, or High, and ranks which contracts a legal team should open first. Built for Accenture with a 7-person Break Through Tech AI Studio team.
outcome: "Tells a legal team which contracts to open first, and shows the words behind every flag."
verb: find
task: Multi-label clause detection + risk triage
data: CUAD, 510 commercial contracts, 41 expert-annotated clause types
model: Fine-tuned Legal-BERT with per-category thresholds, plus a rule-based risk scorer
metric: 0.803 macro F1 on the official test split (10 priority clause types), up from 0.683 for TF-IDF
stack: [Python, PyTorch, Hugging Face Transformers, scikit-learn, pandas]
status: shipped
featured: true
homeOrder: 1
order: 2
team: 7-person Break Through Tech AI Studio team, for Accenture
github: https://github.com/Break-Through-Tech/Accenture-1T-contract-review-challenge
date: 2026-09-01
---

Legal and procurement teams review tens of thousands of contracts a year, and only a small number of clauses in them carry real risk: liability caps, change-of-control triggers, non-competes. This project finds those clauses automatically, flags each one Low, Medium, or High risk with the evidence that triggered it, and rolls them up into a contract-level triage score, so a reviewer knows which contracts to open first.

It was a Break Through Tech AI Studio project for Accenture, September through December 2026, on the public [CUAD dataset](https://github.com/TheAtticusProject/cuad): 510 commercial contracts with 41 expert-annotated clause categories, split at the contract level into the official 408 training and 102 test contracts. We focused on 10 priority categories. The project is complete.

## The pipeline

Contract text → cleaning and chunking → multi-label clause classification → clause register with evidence → rule-based risk scoring → ranked contracts.

The risk layer is deliberately rule-based. CUAD has no risk labels, so the scores have to be explainable, not learned from data that doesn't exist. Every flag cites the words behind it.

## My part

I owned the **data loading and cleaning** workstream, the foundation every model in the repo reads from:

- Wrote the CUAD loader that turns each split into contracts, labeled spans, and a contract-by-category grid, including handling the answer-slot quirks in the official training file.
- Verified the character offsets on all **13,823** annotated spans while keeping the contract text byte-identical, so every label points at exactly the words an expert highlighted.
- Set up the project environment (`pyproject.toml` and a locked `uv.lock`) so everyone ran the same versions.

I built the project's **shared evaluation module**, so the keyword baseline, the TF-IDF baseline, and the final transformer were all scored on identical code, plus **per-category threshold tuning** on 5-fold cross-validation grouped by contract (chunks overlap, so splitting by chunk would leak).

That tuning has an honest two-part story. On the TF-IDF baseline it gained in cross-validation but lost on the held-out test set (0.666 tuned vs 0.683 untuned), so we kept the simpler number as the bar to beat. On the final Legal-BERT model, the same tuning code added about **0.035** macro F1 (0.768 at a flat 0.5 threshold, 0.803 tuned), mostly by cutting false positives.

I also turned the team's risk rubric into the **scorer configuration** (`src/risk.py`): base points per clause type, the red-flag rules, and the Low/Medium/High cutoffs. A teammate's validation review later caught rules that misread for-cause termination as termination for convenience, and fixed them. Last, I wrote the project README.

## Results

Scored once on the official test split (102 contracts), across the 10 priority clause types:

| Model | Macro F1 | Micro F1 |
|---|---:|---:|
| Keyword rules | 0.545 | n/a |
| TF-IDF + logistic regression | 0.683 | 0.716 |
| **Legal-BERT, tuned thresholds** | **0.803** | **0.829** |

![Horizontal bar chart comparing chunk-level F1 for the TF-IDF baseline and Legal-BERT in each of the 10 priority clause categories. Legal-BERT is higher in every category, from 0.94 on Governing Law down to 0.69 on Exclusivity.](./f1-by-category.png)

At the contract level (is this clause type anywhere in the contract?), Legal-BERT reached **0.896** macro F1, up from 0.829 for TF-IDF.

The biggest gains were exactly where bag-of-words ran out: clauses that depend on *who may do what*. Change of Control went from 0.44 to 0.72 F1, Termination for Convenience from 0.55 to 0.75, Exclusivity from 0.51 to 0.69.

## Did the triage work?

The reference here is the same risk rubric applied to CUAD's expert-annotated clauses, so this measures how faithfully the model pipeline reproduces the rubric, not whether the rubric matches a lawyer's judgment.

- Contract rankings matched the reference with a **0.91** Spearman correlation.
- **83%** of the clauses the pipeline marked High were High in the reference.
- Once a clause was detected, its risk level matched **99.4%** of the time. The remaining High-risk misses were Uncapped Liability clauses the model never found, so detection, not scoring, is the bottleneck.

## What I'd do next

- Have legal experts hand-rank a sample of clauses, to test the rubric itself.
- Improve recall on Uncapped Liability, the main source of missed High-risk clauses.
- Run more seeds. Every result above comes from a single training run.
