# kan-do

A personal kanban to-do board. Your tasks live in one file, `kan-do.json`, in a folder you choose.

![A kan-do board with four color-coded lanes of tasks](docs/screenshot.png)

## Install

Download the latest version from the [releases page](https://github.com/phillipsheridan/kan-do/releases/latest).
kan-do isn't signed with a paid certificate yet, so your computer will warn you the first time.

**Windows:** run the `.exe`. If SmartScreen appears, click **More info**, then **Run anyway**.

**Mac:** open the `.dmg` and drag kan-do to Applications. Open it once and dismiss the warning, then go to
**System Settings > Privacy & Security**, scroll down and click **Open Anyway**.

## Use

The first launch asks where to keep your list, and kan-do remembers the answer. To move it later, use the
sliders button (top right) and **Change location**.

| To | Do this |
| --- | --- |
| Add a task | Type in the box at the bottom of a lane and press Enter |
| Move a task | Drag it |
| Set priority or labels | Right-click the task |
| Set a deadline | Right-click the task and choose **Set deadline** |
| See deadlines on a timeline | Click **Timeline** at the top |
| Edit a task | Click it, then click the pencil |
| Add a lane | Right-click empty space, or use **Add lane** |
| Reorder lanes | Drag a lane by its header |
| Color, move or delete a lane | Use the lane's **...** menu |
| Rename a lane | Click its name |
| Undo | Ctrl+Z |

Deadline bars start green, turn yellow as time runs out, and are red in the last day. They need one lane marked
as **Tasks here are done** (in its **...** menu), so finished tasks don't show as overdue.

## Develop

    npm install
    npm start        # run the app
    npm test         # storage and deadline tests
    npm run dist     # build an installer for this computer into dist/

## Release

    npm version patch            # or minor / major: updates the version, commits and tags it
    git push --follow-tags

GitHub Actions builds both installers and attaches them to a draft release. Check it, then publish it from
the releases page. To try the builds without releasing, run the workflow by hand from the Actions tab.
