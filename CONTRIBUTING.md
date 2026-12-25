# Helping with Skerryhold

Thank you for looking. Fixes to the board, the menus, the rules, the bots and the website are all welcome.

## Before you start

- **Small fix?** Just send it.
- **Bigger change, or a change to the rules?** Open an issue first, so you don't spend a weekend on something we can't take.
- The rules stay close to the classic game: four players to 10 points, one against one to 15.

## Send a change

1. Fork the repository and make a branch.
2. Run `npm install`, then `npm run dev`, and try your change at http://localhost:8800/play/.
3. Run `npm test`.
4. Open a pull request. Say what changed and why. For anything you can see, add a picture from before and after.

The tests run on their own. A person reads every pull request. Once merged, your change goes into the live game with the next release.

## Things to know

- `src/game` runs in the browser, in the bots' workers and on the server. Keep it free of browser code, dependencies, clocks and `Math.random`. Pass randomness in through the seed.
- The server checks every online move with `src/game/legal.js`. If you add a move, add it there and to `test/legal.mjs`.
- Changes to boards, costs or bots change our published numbers, so they can take longer to go live.
- Check your change on a phone-sized window and with a keyboard.
- No new trackers, ads or outside requests.
- Don't put real names, email addresses or keys in code, tests, issues or pictures.
- Only send work you made or have the right to share. By sending it, you agree that it is released under the MIT licence.

Be kind. People who are not will be asked to leave.
