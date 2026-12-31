# Discord presence

## How to use it

Switch it on with Discord open. Discord then writes "Listening to Apple Music" in the member list, with the song's
cover, title and artist.

## Settings

- **Name shown in the member list**: what follows "Listening to": the artist, the title, or the application's name.
- **Show the song's cover**: the cover from Apple's catalog, or from Deezer's for the explicit songs that Apple's
  public search leaves out; without it, Ampify's logo.
- **Animated covers, for the few albums that have one** (off at first): an album with a motion artwork in Apple Music
  shows it moving in Discord, as Music Presence does. Discord shows no video, so Ampify makes the video an animated WebP
  on your PC (200 pixels, the whole loop at Apple's own pace, lighter for a busy video; a few seconds of work) and puts
  it on a free host, once per album. Up to Ampify 1.9.7, it is a GIF: 256 colours, less smooth and cut at 20 seconds. Apple gives a motion artwork to few albums (Currents, SOS or Midnights
  have one, most albums and singles do not): the others keep their still cover.
  When the host is down, the image goes to the next one; if none works, the album keeps its still cover.
- **Put your own covers online**: a file of your own, or a song of the catalog whose cover you changed in Apple Music,
  shows the cover you see in the player. It is sent to a free host that deletes it later (envs.sh, 14 days at most; Ampify
  sends it again just before). Off, Discord shows the catalog's cover, or Ampify's logo for a song the catalog does not have.
  Ampify tells your cover from the catalog's by its colours: one that looks very much like it is not noticed.
- **Show the album when the cover is hovered**: the album's name as the cover's tooltip, and as a third line.
- **Small Apple Music logo on the cover's corner** (off at first): it covers a bit of the picture. The pause badge takes
  its place while paused.
- **Show the time elapsed**: Discord's progress bar.
- **Title, artist and cover open Apple Music**: each one links to its page on music.apple.com (a song found on Deezer
  only: Apple Music's search for it).
- **Stay visible while paused**: keeps the status, with a pause badge.
- **First and second button**: Apple Music, Other platforms (a song.link page with the song on Spotify, YouTube Music,
  Deezer, Tidal and others), YouTube Music, Spotify, your own button, or none.
- **Custom button: label** and **Custom button: link (https)**: the button shown when "Custom button" is chosen above,
  as in Music Presence. Discord keeps the first 32 characters of the label; the link must start with `https://`.
  Discord shows buttons to the people who look at your profile, not to you.

## What leaves your PC

The song's catalog id, or its title and artist, go to Apple Music's catalog, once per song, to find its cover and links:
through the API of Apple's web player (music.apple.com, amp-api.music.apple.com), with the public token its page
carries, as Music Presence does; the iTunes Search API when that token cannot be read; Deezer's public search when Apple
has no such song. Nothing goes to a server of Ampify. Your own covers go to envs.sh (else x0.at, else
litterbox.catbox.moe) only while that setting is on. With animated covers on, the album's motion artwork is read from
Apple's video host (mvod.itunes.apple.com) and the image made of it goes to envs.sh, else pomf.lain.la (which keeps
files for good),
x0.at or litterbox.catbox.moe.
