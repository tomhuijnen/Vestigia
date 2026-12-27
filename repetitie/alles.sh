#!/bin/bash
# tijdelijk: repetitie van 1 januari in WebKit (branch wordt daarna verwijderd)
export MOTOR=webkit HOME=/root NPM_GLOBAL="$(npm root -g)"
doe(){ UIT="$PWD/uit/$1-$2" APP=$2 THEMA=$3 timeout 330 node repetitie/b.mjs $1 > "log-$1-$2.txt" 2>&1; echo "== $1 op $2 ($3), code $?"; grep -v 'wrapped: ' "log-$1-$2.txt"; echo "   wrapped-kaarten: $(grep -c 'wrapped: ' "log-$1-$2.txt")"; }
case $1 in
 1) doe bekend app light;; 2) doe bekend safari dark;; 3) doe nieuw app light; doe nieuw klein light;; 4) doe lang app light; doe druk safari light;;
 5) doe wissel app light; doe wisselcasus app light;; 6) doe duel app light; doe offline app light; doe duel klein light;;
esac
node repetitie/vel.mjs
