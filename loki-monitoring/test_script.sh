#!/bin/bash
mkdir -p ./logs
while true; do
  # Randomly decide success or failure
  if [ $((RANDOM % 2)) -eq 0 ]; then
    echo "$(date) - Script SUCCESS: Everything is fine" >> ./logs/test_script.log
  else
    echo "$(date) - Script FAIL: Something went wrong!" >> ./logs/test_script.log
  fi
  sleep 5
done

