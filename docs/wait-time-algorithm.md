# FlowCare: Queue Ordering & Wait-Time Algorithm

FlowCare employs a priority queue re-sorting system and a queuing theory-based wait-time estimation algorithm. It adjusts wait times dynamically for patients based on doctor activity, active session progress, and expected emergency bypass interruptions.

---

## 1. Priority Sorting Logic

When a patient checks in, their initial ticket token position is calculated automatically based on their priority tier and check-in time.

### Priority Tier Tiers
* **Emergency** (`emergency`): Highest priority (Weight = 1). Immediately sorted to the top of the waiting list.
* **Senior Citizen** (`senior`): Medium priority (Weight = 2). Sorted below Emergency, but above Normal.
* **Normal** (`normal`): Standard priority (Weight = 3). Sorted below Senior Citizens.

### Sorting Matrix
When a new queue token is generated or when a token gets skipped, the backend queries all active entries with status `'waiting'` for the clinic. It sorts them according to the following javascript comparator logic:

```javascript
activeQueue.sort((a, b) => {
  const weights = { emergency: 1, senior: 2, normal: 3 };
  
  // 1. Sort by priority tier weight first
  if (weights[a.priority] !== weights[b.priority]) {
    return weights[a.priority] - weights[b.priority];
  }
  
  // 2. Sort by FIFO (first-in-first-out) check-in time if priorities are equal
  return new Date(a.created_at) - new Date(b.created_at);
});

// Re-write resulting indices back to database: queue_entries.position
activeQueue.forEach((entry, index) => {
  entry.position = index + 1; // 1-indexed position
});
```

---

## 2. Dynamic Wait-Time Formula

For a patient at position $N$ in the sorted wait list:

$$\text{EstimatedWaitTime}_N = \frac{W_{\text{static}}}{1 - \left(\lambda_E \times \frac{\text{AvgConsultDuration}}{\text{ActiveDoctors}}\right)}$$

---

### Step A: Calculate Static Wait Time ($W_{\text{static}}$)
The base wait time assumes that the queue list is static and no new high-priority patients will bypass this patient:

$$W_{\text{static}} = \frac{(\text{PatientsAhead}_N \times \text{AvgConsultDuration})}{\text{ActiveDoctors}} + \text{ConsultOverhead}$$

* **$\text{PatientsAhead}_N$**: The count of waiting patients sorted ahead of patient $N$ in the active waiting queue (computed by querying active items where status is `'waiting'` and position is less than $N$).
* **$\text{AvgConsultDuration}$**: The rolling average consult duration computed from historical consultations completed at the clinic in the past 24 hours. Defaults to $600\text{ seconds}$ (10 minutes) if no history is recorded.
* **$\text{ActiveDoctors}$**: Count of clinic doctors with status `'active'`.
  * If $\text{ActiveDoctors} = 0$, the queue is stalled. The estimated wait time is flagged as `null` or `-1` (displays "Queue Paused" on screen).
* **$\text{ConsultOverhead}$**: Estimated remaining time for patients currently consulting in active doctor rooms:
  $$\text{ConsultOverhead} = \frac{1}{\text{ActiveDoctors}} \sum_{d \in \text{Doctors}} \max\left(0, \text{AvgConsultDuration} - (\text{CurrentTime} - \text{ConsultStart}_d)\right)$$

---

### Step B: Apply Emergency Arrival Adjustment
Because `emergency` patients bypass both normal and senior priority groups, any emergency patient checking in *after* patient $N$ has checked in will cut in front of them, adding an average delay of one full consultation slot duration.

To account for this, we apply a mathematical queue adjustment multiplier:
* Let $\lambda_E$ be the clinic's average emergency check-in rate (emergencies per second).
  * *Example:* If a clinic receives 1 emergency every 2 hours on average, then $\lambda_E = 1 / 7200 \text{ s} \approx 0.000139 \text{ /s}$.
* During the patient's wait period ($W_{\text{final}}$), the expected number of new emergency arrivals is $\lambda_E \times W_{\text{final}}$.
* Each emergency arrival adds an expected wait time of $\frac{\text{AvgConsultDuration}}{\text{ActiveDoctors}}$ to patient $N$.
* The final wait time equation represents a feedback loop:
  $$W_{\text{final}} = W_{\text{static}} + \left(\lambda_E \times W_{\text{final}}\right) \times \frac{\text{AvgConsultDuration}}{\text{ActiveDoctors}}$$
* Solving for $W_{\text{final}}$ gives:
  $$W_{\text{final}} = \frac{W_{\text{static}}}{1 - \left(\lambda_E \times \frac{\text{AvgConsultDuration}}{\text{ActiveDoctors}}\right)}$$

### Safety Constraints & Bounds
1. **Emergency Patients**: For patients with `priority = 'emergency'`, the adjustment denominator is set to $1.0$ (i.e. $W_{\text{final}} = W_{\text{static}}$) because new emergency arrivals will be sorted behind them (FIFO order among emergencies) and they cannot be bypassed by any lower category.
2. **System Saturation Cap**: If the emergency arrival rate is high such that:
   $$\lambda_E \times \frac{\text{AvgConsultDuration}}{\text{ActiveDoctors}} \ge 0.85$$
   the denominator is capped at $0.15$ to prevent division by zero or explosive estimations, representing a practical upper limit for wait-time predictions in front-end displays.
3. **Database Storage**: The resulting value $W_{\text{final}}$ is stored in `queue_entries.estimated_wait_time` (in seconds) during re-calculation updates.
