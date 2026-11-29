# design-task-grader

A small grader for engineering design answers. You give it a JSONL file of answers (for example, answers written by an AI model). It recomputes the physics itself, checks every design rule, and prints a Markdown report with a failure tag for each broken rule.

Independent demo, not affiliated with Gramian Consulting Group (cliente não diz).

I wrote it after reading a job post about benchmarks for AI models on simulation-based engineering design. The part that interested me is checking an answer against rules and a reference calculation, and noticing when the answer's own stated number does not match the recomputed one.

## Tasks

- `rc-lowpass`: RC low-pass filter with cutoff 1 kHz, +/-5%. R must be an E12 value (1 kOhm to 100 kOhm) and C an E6 value.
- `cantilever-beam`: steel cantilever, 0.5 m long, 200 N at the tip. Deflection at most 2 mm, stress at most 125 MPa, mass at most 3 kg.

Each task is a short formula (`fc = 1/(2*pi*R*C)`, `d = P*L^3/(3*E*I)`) plus a list of constraints, all in `src/tasks.mjs`.

## Run

Node 20 or newer. No dependencies.

```
node src/cli.mjs data/sample-answers.jsonl
node --test
```

The CLI exits with 0 when every answer passes and 1 otherwise.

Each input line looks like this:

```
{"id":"rc-5","task":"rc-lowpass","answer":{"R_ohm":3300,"C_farad":4.7e-8},"claimed":1026}
```

`claimed` is optional. It is the value the answer says its own design reaches (cutoff in Hz, or deflection in m).

## Failure tags

- `constraint:<id>`: a design rule was broken.
- `claim_mismatch`: the claimed value is more than 2% away from the recomputed one.
- `missing_field:<name>`, `bad_number:<name>`, `unknown_task`: the input was not usable.

## Sample output

The sample file in `data/` is invented example data. Of 8 answers, 2 pass. Two answers (`rc-2`, `rc-3`) reach a cutoff in the 950 to 1050 Hz band but use a 1.6 kOhm and a 16 kOhm resistor, which are not E12 values. A grader that only checked the cutoff would pass them. Two beam answers state a deflection that is far from the recomputed one.

## What was tested

- 9 offline tests with `node --test`, run locally and in GitHub Actions (`.github/workflows/test.yml`).
- The beam formulas match a hand calculation for a 20 x 30 mm section (deflection 0.926 mm, stress 33.3 MPa).
- The E-series check, the claim check, missing and invalid fields, a broken JSONL line, and the sample file totals.

## What was not tested

- The formulas were not compared against a simulation tool. They are textbook closed-form models: ideal components, a straight beam, no tolerance stack-up, no buckling, no fatigue.
- No real model answers were used. The sample data is made up.
- The E-series check allows 0.5% rounding. Values written with fewer digits than that are not covered.
- Only two tasks exist. Adding a task means writing its model and constraints by hand.
