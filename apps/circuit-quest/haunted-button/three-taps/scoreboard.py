"""Three identical scores. Who actually tapped three times?

Each string is a made-up button log. A pull-up makes idle 1
and pressed 0. Samples are 10 ms apart. Start released.
"""

players = {
    "A": "111001001000000111111111",
    "B": "111000111000111000111111",
    "C": "111001100011110001111111",
}


def presses(samples, need):
    """Return the zero-based sample indices of accepted presses."""
    stable = "1"
    streak = 0
    events = []
    for i, sample in enumerate(samples):
        if sample == stable:
            streak = 0
        else:
            streak += 1
            if streak >= need:
                stable = sample
                streak = 0
                if stable == "0":
                    events.append(i)
    return events


if __name__ == "__main__":
    print("Matching samples | A B C")
    for need in (1, 2, 3, 4):
        scores = [len(presses(row, need)) for row in players.values()]
        print(f"{need:16} |", *scores)
