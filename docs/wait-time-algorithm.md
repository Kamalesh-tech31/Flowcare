# FlowCare: Queue Ordering & Wait-Time Algorithm

FlowCare uses a priority-based ordering system and a wait-time estimator that updates the global queue as patients arrive, skip, or get called.

## 1. Priority Sorting Logic

### Priority Tiers
- **Emergency** (`emergency`): Highest priority.
- **Senior** (`senior`): Medium priority.
- **Normal** (`normal`): Standard priority.

When queue entries are recalculated, waiting patients are sorted by priority and then by check-in order.

```javascript
const weights = { emergency: 1, senior: 2, normal: 3 };

waitingQueue.sort((a, b) => {
  if (weights[a.priority] !== weights[b.priority]) {
    return weights[a.priority] - weights[b.priority];
  }
  return new Date(a.created_at) - new Date(b.created_at);
});

waitingQueue.forEach((entry, index) => {
  entry.position = index + 1;
});
```

## 2. Wait-Time Estimation

Estimated wait time for each waiting patient is computed from the number of people ahead and the average consultation duration from recent completed consultations.

### Formula
```
EstimatedWaitTime = PatientsAhead * AvgConsultDuration
```

### Computation Details
- `PatientsAhead`: Count of waiting patients positioned ahead of the current token.
- `AvgConsultDuration`: Rolling average consult duration from completed consultations over the past 24 hours.
- If there is no historical consult data, a default duration of 600 seconds (10 minutes) is used.

### Output
The resulting `estimated_wait_time` is stored in seconds in `queue_entries`.
