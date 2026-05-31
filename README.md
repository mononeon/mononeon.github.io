# Magical Tiered Cake Visualizer (Codeforces Round 1101 Problem D)

A web-based interactive visualizer for the "Magical Tiered Cake" problem. You can read the original problem statement [here](https://codeforces.com/contest/2232/problem/D).

## Modes
- **Auto Play:** The simulator mathematically calculates the optimal sequence of moves and animates them. You can pause, step forward/backward, or jump directly to any specific move number.
- **Manual Mode:** Try to solve the puzzle yourself. The simulator checks your `a[i]` constraints in real-time, highlights the disks that are currently legally allowed to move, and enforces standard Tower of Hanoi placement rules.

---

## Optimal Solution Editorial

### The Approach
This problem is a constrained variation of the classic Tower of Hanoi. We need to move $n$ disks from peg 1 to peg 3. The twist is that disk $m$ can only move if there are exactly $a_m$ smaller disks stacked directly on top of it, which is 0 in case of classic Tower of Hanoi.

First, if $a_m \ge m$ for any disk, the puzzle is impossible because there are only $m-1$ disks smaller than $m$ in total.

To move disk $m$ from its source peg (S) to its destination peg (D), we have to set up the board to meet its constraint:
1. We must leave exactly $a_m$ smaller disks on peg S. To respect the fundamental Hanoi rule (larger disks cannot sit on smaller ones), these *must* be the largest available smaller disks: sizes from $(m - a_m)$ to $(m - 1)$.
2. The remaining smallest disks—which total $k = m - 1 - a_m$ (sizes $1$ to $k$)—must be moved entirely out of the way to the extra peg (E).

To do this programmatically, we maintain an array of the ultimate target destinations for all disks. When it is time to move disk $m$, we temporarily *change* the targets of the smaller disks to force them into the required setup:
- Temporary target for disks $1$ to $k$: Extra peg (E)
- Temporary target for disks $k+1$ to $m-1$: Source peg (S)

We recursively move the $m-1$ disks to these temporary targets, move disk $m$ to D, restore the original targets, and recursively move the $m-1$ disks again to their true destinations.
