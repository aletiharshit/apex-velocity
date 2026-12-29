# Retirement lifecycle

The shared reason check prioritizes exhausted tread at any corner regardless of mechanical settings. With performance damage and failures enabled, engine, suspension or floor damage at 1 also retires the driver. Stopping, braking, queueing and scheduled service have no failure trigger. Fuel exhaustion, independent gearbox or steering failure, thermal destruction and fire remain unmodelled.

Car.checkFailure latches the cause, race clock, lap and running position and cancels service. Car.coast integrates drag and rolling deceleration at 120 Hz with a yaw disturbance for tyre failure and track boundary containment. No further competitive inputs are accepted. The stopped vehicle can be removed by race control. This is a simplified coast model without detailed carcass deformation.

The room owns the car through its reconnect window. Pit requests and propulsion cannot revive a DNF. Use a fresh offline attempt or a new race. Spectating changes the view locally. Retirements are session data without persistent account history.

