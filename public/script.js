// Bar Tab Tracker - Main JavaScript

class BarTabTracker {
    constructor() {
        this.currentUserId = null;
        this.users = [];
        this.drinks = [];
        this.allDrinks = []; // Combined drinks from all users
        this.userTimers = new Map(); // Store individual user timers
        this.userBACs = new Map(); // Store individual user BAC data
        this.lastDrinkData = null; // Store last drink for quick add
        
        this.initializeApp();
    }

    async initializeApp() {
        await this.loadUsers();
        this.setupEventListeners();
        this.updateUserSelector();
        
        // If no users exist, create a default user
        if (this.users.length === 0) {
            await this.createDefaultUser();
        } else {
            // Select the first user by default
            this.currentUserId = this.users[0].id;
        await this.loadUserProfile();
            await this.loadAllDrinks();
        this.updateTabTotal();
            this.createUserTimers();
            this.startAllUserTimers();
        }
    }

    setupEventListeners() {
        // User management
        document.getElementById('addUserBtn').addEventListener('click', () => this.showAddUserForm());
        document.getElementById('userSelector').addEventListener('change', (e) => this.switchUser(e.target.value));
        document.getElementById('deleteUserBtn').addEventListener('click', () => this.deleteCurrentUser());

        // User profile form
        document.getElementById('userForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveUserProfile();
        });

        // Drink form
        document.getElementById('drinkForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addDrink();
        });

        // Monitor form changes to enable/disable "Add Another" button
        document.getElementById('drinkForm').addEventListener('input', () => {
            const hasFormData = document.getElementById('drinkName').value && 
                               document.getElementById('alcoholPercentage').value && 
                               document.getElementById('volumeOz').value && 
                               document.getElementById('price').value;
            
            if (hasFormData && this.lastDrinkData) {
                document.getElementById('addAnotherBtn').disabled = false;
            } else {
                document.getElementById('addAnotherBtn').disabled = true;
            }
        });

        // Quick add another drink
        document.getElementById('addAnotherBtn').addEventListener('click', () => this.addAnotherDrink());
    }

    setupEventListeners() {
        // User management
        document.getElementById('addUserBtn').addEventListener('click', () => this.showAddUserForm());
        document.getElementById('userSelector').addEventListener('change', (e) => this.switchUser(e.target.value));
        document.getElementById('deleteUserBtn').addEventListener('click', () => this.deleteCurrentUser());

        // User profile form
        document.getElementById('userForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveUserProfile();
        });

        // View drinks history button
        document.getElementById('viewDrinksHistoryBtn').addEventListener('click', () => {
            document.getElementById('drinksList').scrollIntoView({ behavior: 'smooth' });
        });
    }

    async loadUsers() {
        try {
            const response = await fetch('/api/users');
            if (response.ok) {
                this.users = await response.json();
            }
        } catch (error) {
            console.error('Error loading users:', error);
        }
    }

    async loadUserProfile() {
        if (!this.currentUserId) return;
        
        try {
            const response = await fetch(`/api/users/${this.currentUserId}`);
            if (response.ok) {
                const user = await response.json();
                if (user) {
                    document.getElementById('userName').value = user.name || '';
                    document.getElementById('userWeight').value = user.weight || '';
                    document.getElementById('userHeight').value = user.height || '';
                    document.getElementById('userSex').value = user.sex || 'male';
                }
            }
        } catch (error) {
            console.error('Error loading user profile:', error);
        }
    }

    async saveUserProfile() {
        const userData = {
            name: document.getElementById('userName').value,
            weight: parseFloat(document.getElementById('userWeight').value),
            height: parseFloat(document.getElementById('userHeight').value),
            sex: document.getElementById('userSex').value
        };

        if (this.currentUserId) {
            userData.id = this.currentUserId;
        }

        try {
            const response = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });

            if (response.ok) {
                const result = await response.json();
                if (!this.currentUserId) {
                    this.currentUserId = result.id;
                    this.users.push({ id: result.id, ...userData });
                    this.updateUserSelector();
                }
                this.showMessage('Profile saved successfully!', 'success');
                // Refresh user timers to update BAC calculations with new profile data
                this.createUserTimers();
                // Update drinking pace for all users after profile update
                this.users.forEach(user => {
                    this.updateUserDrinkingPace(user.id);
                });
            } else {
                this.showMessage('Error saving profile', 'error');
            }
        } catch (error) {
            console.error('Error saving profile:', error);
            this.showMessage('Error saving profile', 'error');
        }
    }

    showAddUserForm() {
        this.currentUserId = null;
        document.getElementById('userForm').reset();
        document.getElementById('userProfileForm').classList.remove('hidden');
        document.getElementById('deleteUserBtn').classList.add('hidden');
        
        // Disable "Add Another" button when adding new user
        document.getElementById('addAnotherBtn').disabled = true;
        this.lastDrinkData = null;
    }

    async switchUser(userId) {
        if (!userId) return;
        
        this.currentUserId = parseInt(userId);
        await this.loadUserProfile();
        await this.loadUserDrinks();
        this.updateTabTotal();
        this.createUserTimers();
        // Update drinking pace for all users after switching
        this.users.forEach(user => {
            this.updateUserDrinkingPace(user.id);
        });
        
        document.getElementById('userProfileForm').classList.remove('hidden');
        document.getElementById('deleteUserBtn').classList.remove('hidden');
        
        // Disable "Add Another" button when switching users
        document.getElementById('addAnotherBtn').disabled = true;
        this.lastDrinkData = null;
    }

    async deleteCurrentUser() {
        if (!this.currentUserId || this.users.length <= 1) return;
        
        if (confirm('Are you sure you want to delete this user? This will also delete all their drink history.')) {
            try {
                const response = await fetch(`/api/users/${this.currentUserId}`, {
                    method: 'DELETE'
                });
                
                if (response.ok) {
                    this.users = this.users.filter(u => u.id !== this.currentUserId);
                    this.updateUserSelector();
                    
                    // Switch to first available user
                    if (this.users.length > 0) {
                        await this.switchUser(this.users[0].id);
                    } else {
                        this.currentUserId = null;
                        this.drinks = [];
                        this.displayDrinks();
                        this.updateTabTotal();
                        this.createUserTimers();
                        document.getElementById('userProfileForm').classList.add('hidden');
                    }
                    
                    this.showMessage('User deleted successfully!', 'success');
                }
            } catch (error) {
                console.error('Error deleting user:', error);
                this.showMessage('Error deleting user', 'error');
            }
        }
    }

    updateUserSelector() {
        const selector = document.getElementById('userSelector');
        selector.innerHTML = '<option value="">Select a user...</option>';
        
        this.users.forEach(user => {
            const option = document.createElement('option');
            option.value = user.id;
            option.textContent = user.name;
            if (user.id === this.currentUserId) {
                option.selected = true;
            }
            selector.appendChild(option);
        });
    }

    async createDefaultUser() {
        const defaultUser = {
            name: 'Default User',
            weight: 150,
            height: 70,
            sex: 'male'
        };
        
        try {
            const response = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(defaultUser)
            });
            
            if (response.ok) {
                const result = await response.json();
                this.currentUserId = result.id;
                this.users.push({ id: result.id, ...defaultUser });
                this.updateUserSelector();
                await this.loadUserProfile();
                this.createUserTimers();
                // Update drinking pace for all users after creating default user
                this.users.forEach(user => {
                    this.updateUserDrinkingPace(user.id);
                });
                this.showMessage('Default user created!', 'success');
            }
        } catch (error) {
            console.error('Error creating default user:', error);
        }
    }

    async loadAllDrinks() {
        try {
            // Load drinks for all users
            const allDrinksPromises = this.users.map(user => 
                fetch(`/api/drinks/${user.id}`).then(res => res.json())
            );
            
            const allDrinksArrays = await Promise.all(allDrinksPromises);
            this.allDrinks = allDrinksArrays.flat().sort((a, b) => 
                new Date(b.order_time) - new Date(a.order_time)
            );
            
            // Load current user's drinks
            if (this.currentUserId) {
                await this.loadUserDrinks();
            }
            
            this.displayDrinks();
            this.updateCombinedStats();
            this.createUserTimers();
            // Update drinking pace for all users after loading drinks
            this.users.forEach(user => {
                this.updateUserDrinkingPace(user.id);
            });
        } catch (error) {
            console.error('Error loading all drinks:', error);
        }
    }

    async loadUserDrinks() {
        if (!this.currentUserId) return;
        
        try {
            const response = await fetch(`/api/drinks/${this.currentUserId}`);
            if (response.ok) {
                this.drinks = await response.json();
            }
        } catch (error) {
            console.error('Error loading user drinks:', error);
        }
    }

    createUserTimers() {
        const userWindowsSection = document.getElementById('userWindowsSection');
        userWindowsSection.innerHTML = '';
        
        this.users.forEach(user => {
            const userDrinks = this.allDrinks.filter(drink => drink.user_id === user.id);
            const lastDrink = userDrinks[0]; // Most recent drink
            
            const userWindow = document.createElement('div');
            userWindow.className = 'bg-white/10 backdrop-blur-sm rounded-lg p-6 mb-6';
            userWindow.innerHTML = `
                <div class="mb-6">
                    <h2 class="text-3xl font-bold text-center mb-2 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                        👤 ${user.name}'s Window
                    </h2>
                </div>
                
                <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                    <!-- User Timer -->
                    <div class="text-center bg-white/5 rounded-lg p-4">
                        <h3 class="text-xl font-semibold mb-3 text-green-400">⏱️ Timer</h3>
                        <div class="text-sm text-gray-300 mb-2" id="timer-label-${user.id}">
                            ${lastDrink ? 'Time since last drink:' : 'No drinks yet'}
                        </div>
                        <div class="text-4xl font-mono mb-4" id="timer-${user.id}">00:00:00</div>
                        <div class="space-x-2">
                            <button class="bg-green-600 hover:bg-green-700 px-3 py-2 rounded-lg font-medium transition-colors" 
                                    onclick="app.startUserTimer(${user.id})">
                                Start
                            </button>
                            <button class="bg-red-600 hover:bg-red-700 px-3 py-2 rounded-lg font-medium transition-colors" 
                                    onclick="app.stopUserTimer(${user.id})">
                                Stop
                            </button>
                            <button class="bg-gray-600 hover:bg-gray-700 px-3 py-2 rounded-lg font-medium transition-colors" 
                                    onclick="app.resetUserTimer(${user.id})">
                                Reset
                            </button>
                        </div>
                    </div>
                    
                    <!-- User BAC Calculator -->
                    <div class="text-center bg-white/5 rounded-lg p-4">
                        <h3 class="text-xl font-semibold mb-3 text-red-400">🧪 BAC</h3>
                        <div class="text-3xl font-bold text-red-400 mb-2" id="bac-${user.id}">0.000%</div>
                        <div class="text-sm text-gray-300 mb-3">Blood Alcohol Content</div>
                        <div class="text-sm text-gray-300 space-y-1">
                            <div>Time since first: <span id="time-since-first-${user.id}">0:00:00</span></div>
                            <div>Total alcohol: <span id="total-alcohol-${user.id}">0</span> oz</div>
                        </div>
                    </div>
                    
                    <!-- User Drinking Pace -->
                    <div class="text-center bg-white/5 rounded-lg p-4">
                        <h3 class="text-xl font-semibold mb-3 text-blue-400">📊 Drinking Pace</h3>
                        <div class="space-y-3">
                            <div>
                                <div class="text-2xl font-bold text-blue-400" id="avg-time-between-${user.id}">--</div>
                                <div class="text-sm text-gray-300">Avg Time Between</div>
                            </div>
                            <div>
                                <div class="text-2xl font-bold text-purple-400" id="drinks-per-hour-${user.id}">--</div>
                                <div class="text-sm text-gray-300">Drinks/Hour</div>
                            </div>
                            <div>
                                <div class="text-2xl font-bold text-green-400" id="session-duration-${user.id}">--</div>
                                <div class="text-sm text-gray-300">Session Duration</div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- User Action Buttons -->
                <div class="flex justify-center gap-4">
                    <button class="bg-green-600 hover:bg-green-700 px-6 py-3 rounded-lg font-medium transition-colors text-lg" 
                            onclick="app.addAnotherDrinkForUser(${user.id})">
                        🍺 Add Another Drink
                    </button>
                    <button class="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-lg font-medium transition-colors text-lg" 
                            onclick="app.openDrinkMenu(${user.id})">
                        🍷 Change Drink
                    </button>
                </div>
            `;
            
            userWindowsSection.appendChild(userWindow);
            
            // Initialize timer data for this user
            this.userTimers.set(user.id, {
                interval: null,
                startTime: null,
                isRunning: false
            });
            
            // Initialize BAC data for this user
            this.userBACs.set(user.id, {
                firstDrinkTime: null,
                totalAlcohol: 0
            });
            
            // Update this user's display
            this.updateUserTimerDisplay(user.id);
            this.updateUserBAC(user.id);
            this.updateUserDrinkingPace(user.id);
        });
    }



    // Individual user timer methods
    startUserTimer(userId) {
        const timer = this.userTimers.get(userId);
        if (timer && !timer.isRunning) {
            timer.isRunning = true;
            timer.startTime = Date.now();
            timer.interval = setInterval(() => this.updateUserTimerDisplay(userId), 1000);
        }
    }

    stopUserTimer(userId) {
        const timer = this.userTimers.get(userId);
        if (timer && timer.isRunning) {
            timer.isRunning = false;
            if (timer.interval) {
                clearInterval(timer.interval);
                timer.interval = null;
            }
        }
    }

    resetUserTimer(userId) {
        this.stopUserTimer(userId);
        const timer = this.userTimers.get(userId);
        if (timer) {
            timer.startTime = null;
        }
        this.updateUserTimerDisplay(userId);
    }

    updateUserTimerDisplay(userId) {
        const timer = this.userTimers.get(userId);
        const userDrinks = this.allDrinks.filter(drink => drink.user_id === userId);
        const lastDrink = userDrinks[0];
        
        let displayText = '00:00:00';
        let labelText = 'No drinks yet';
        
        if (lastDrink) {
            const timeSinceLastDrink = Date.now() - new Date(lastDrink.order_time).getTime();
            const hours = Math.floor(timeSinceLastDrink / 3600000);
            const minutes = Math.floor((timeSinceLastDrink % 3600000) / 60000);
            const seconds = Math.floor((timeSinceLastDrink % 60000) / 1000);
            
            displayText = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            labelText = 'Time since last drink:';
        }
        
        const timerElement = document.getElementById(`timer-${userId}`);
        const labelElement = document.getElementById(`timer-label-${userId}`);
        
        if (timerElement) timerElement.textContent = displayText;
        if (labelElement) labelElement.textContent = labelText;
    }

    updateUserBAC(userId) {
        const userDrinks = this.allDrinks.filter(drink => drink.user_id === userId);
        const user = this.users.find(u => u.id === userId);
        
        if (!user || userDrinks.length === 0) {
            document.getElementById(`bac-${userId}`).textContent = '0.000%';
            document.getElementById(`time-since-first-${userId}`).textContent = '0:00:00';
            document.getElementById(`total-alcohol-${userId}`).textContent = '0';
            return;
        }
        
        // Calculate total alcohol for this user
        const totalAlcohol = userDrinks.reduce((sum, drink) => {
            return sum + ((drink.alcohol_percentage / 100) * drink.volume_ml);
        }, 0);
        
        // Get first drink time for this user
        const firstDrink = userDrinks[userDrinks.length - 1]; // Oldest drink
        const firstDrinkTime = new Date(firstDrink.order_time);
        const timeSinceFirst = Date.now() - firstDrinkTime.getTime();
        const hoursSinceFirst = timeSinceFirst / (1000 * 60 * 60);
        
        // Calculate BAC using Widmark formula
        const bac = this.calculateBAC(totalAlcohol, user.weight || 150, user.height || 70, user.sex || 'male', hoursSinceFirst);
        
        // Update displays
        document.getElementById(`bac-${userId}`).textContent = `${bac.toFixed(3)}%`;
        document.getElementById(`total-alcohol-${userId}`).textContent = (totalAlcohol / 29.5735).toFixed(1);
        
        // Format time since first drink
        const hours = Math.floor(hoursSinceFirst);
        const minutes = Math.floor((hoursSinceFirst % 1) * 60);
        document.getElementById(`time-since-first-${userId}`).textContent = `${hours}:${minutes.toString().padStart(2, '0')}:00`;
        
        // Update BAC color based on level
        const bacElement = document.getElementById(`bac-${userId}`);
        if (bac >= 0.08) {
            bacElement.className = 'text-3xl font-bold text-red-600 mb-2';
        } else if (bac >= 0.05) {
            bacElement.className = 'text-3xl font-bold text-orange-500 mb-2';
        } else {
            bacElement.className = 'text-3xl font-bold text-red-400 mb-2';
        }
    }

    updateUserDrinkingPace(userId) {
        const userDrinks = this.allDrinks.filter(drink => drink.user_id === userId);
        const user = this.users.find(u => u.id === userId);
        
        if (!user || userDrinks.length < 2) {
            document.getElementById(`avg-time-between-${userId}`).textContent = '--';
            document.getElementById(`drinks-per-hour-${userId}`).textContent = '--';
            document.getElementById(`session-duration-${userId}`).textContent = '--';
            return;
        }

        // Calculate average time between drinks for this user
        let totalInterval = 0;
        for (let i = 0; i < userDrinks.length - 1; i++) {
            const currentDrinkTime = new Date(userDrinks[i].order_time);
            const previousDrinkTime = new Date(userDrinks[i + 1].order_time);
            totalInterval += currentDrinkTime - previousDrinkTime;
        }
        const avgIntervalMs = totalInterval / (userDrinks.length - 1);
        const avgHours = Math.floor(avgIntervalMs / 3600000);
        const avgMinutes = Math.floor((avgIntervalMs % 3600000) / 60000);
        const avgSeconds = Math.floor((avgIntervalMs % 60000) / 1000);
        
        let avgTimeText = '';
        if (avgHours > 0) {
            avgTimeText = `${avgHours}h ${avgMinutes}m`;
        } else if (avgMinutes > 0) {
            avgTimeText = `${avgMinutes}m ${avgSeconds}s`;
        } else {
            avgTimeText = `${avgSeconds}s`;
        }
        document.getElementById(`avg-time-between-${userId}`).textContent = avgTimeText;

        // Calculate drinks per hour for this user
        if (userDrinks.length > 0) {
            const firstDrinkTime = new Date(userDrinks[userDrinks.length - 1].order_time);
            const sessionDurationMs = Date.now() - firstDrinkTime.getTime();
            const sessionDurationHours = sessionDurationMs / 3600000;
            const drinksPerHour = userDrinks.length / sessionDurationHours;
            document.getElementById(`drinks-per-hour-${userId}`).textContent = drinksPerHour.toFixed(1);
        }

        // Calculate session duration for this user
        if (userDrinks.length > 0) {
            const firstDrinkTime = new Date(userDrinks[userDrinks.length - 1].order_time);
            const sessionDurationMs = Date.now() - firstDrinkTime.getTime();
            const sessionHours = Math.floor(sessionDurationMs / 3600000);
            const sessionMinutes = Math.floor((sessionDurationMs % 3600000) / 60000);
            const sessionSeconds = Math.floor((sessionDurationMs % 60000) / 1000);
            
            let sessionText = '';
            if (sessionHours > 0) {
                sessionText = `${sessionHours}h ${sessionMinutes}m`;
            } else if (sessionMinutes > 0) {
                sessionText = `${sessionMinutes}m ${sessionSeconds}s`;
            } else {
                sessionText = `${sessionSeconds}s`;
            }
            document.getElementById(`session-duration-${userId}`).textContent = sessionText;
        }
    }

    // Add another drink for a specific user
    async addAnotherDrinkForUser(userId) {
        const userDrinks = this.allDrinks.filter(drink => drink.user_id === userId);
        if (userDrinks.length === 0) {
            this.showMessage('No drinks to add another of. Add a drink first!', 'error');
            return;
        }
        
        const lastDrink = userDrinks[0];
        const drinkData = {
            name: lastDrink.name,
            type: lastDrink.type,
            alcohol_percentage: lastDrink.alcohol_percentage,
            volume_ml: lastDrink.volume_ml,
            price: lastDrink.price,
            user_id: userId
        };

        try {
            const response = await fetch('/api/drinks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(drinkData)
            });

            if (response.ok) {
                const newDrink = await response.json();
                drinkData.id = newDrink.id;
                drinkData.order_time = new Date().toISOString();
                
                // Add to both user drinks and all drinks
                this.drinks.unshift(drinkData);
                this.allDrinks.unshift(drinkData);
                
                // Store last drink data for this user
                this.lastDrinkData = { ...drinkData };
                
                // Update displays
                this.displayDrinks();
                this.updateTabTotal();
                
                // Update the specific user's displays
                this.updateUserTimerDisplay(userId);
                this.updateUserBAC(userId);
                this.updateUserDrinkingPace(userId);
                
                // Update combined stats
                this.updateCombinedStats();
                
                // Hide the form if it's visible
                const drinkFormSection = document.getElementById('drinkFormSection');
                if (drinkFormSection) {
                    drinkFormSection.style.display = 'none';
                }
                
                this.showMessage(`Another ${drinkData.name} added for ${this.users.find(u => u.id === userId).name}!`, 'success');
            } else {
                this.showMessage('Error adding drink', 'error');
            }
        } catch (error) {
            console.error('Error adding drink:', error);
            this.showMessage('Error adding drink', 'error');
        }
    }

    // Open drink menu for a specific user
    openDrinkMenu(userId) {
        // Store the current user ID for the drink form
        this.currentUserId = userId;
        
        // Show the drink form
        this.showDrinkForm();
        
        // Scroll to the drink form
        document.getElementById('drinkForm').scrollIntoView({ behavior: 'smooth' });
    }

    // Show drink form
    showDrinkForm() {
        // Create drink form if it doesn't exist
        if (!document.getElementById('drinkForm')) {
            this.createDrinkForm();
        }
        
        // Show the form section
        document.getElementById('drinkFormSection').style.display = 'block';
        
        // Enable "Add Another" button if we have last drink data
        if (this.lastDrinkData) {
            document.getElementById('addAnotherBtn').disabled = false;
        }
    }

    // Create drink form
    createDrinkForm() {
        const userWindowsSection = document.getElementById('userWindowsSection');
        
        const drinkFormSection = document.createElement('div');
        drinkFormSection.id = 'drinkFormSection';
        drinkFormSection.className = 'bg-white/10 backdrop-blur-sm rounded-lg p-6 mb-6';
        drinkFormSection.style.display = 'none';
        drinkFormSection.innerHTML = `
            <h2 class="text-2xl font-semibold mb-4 text-blue-400">🍷 Add New Drink</h2>
            <form id="drinkForm" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                    <label class="block text-sm font-medium mb-2">Drink Name</label>
                    <input type="text" id="drinkName" class="w-full px-3 py-2 rounded bg-white/20 border border-white/30 text-white placeholder-gray-300" placeholder="e.g., Beer, Wine, Shot">
                </div>
                <div>
                    <label class="block text-sm font-medium mb-2">Type</label>
                    <select id="drinkType" class="w-full px-3 py-2 rounded bg-white/20 border border-white/30 text-white">
                        <option value="beer">Beer</option>
                        <option value="wine">Wine</option>
                        <option value="spirit">Spirit</option>
                        <option value="cocktail">Cocktail</option>
                        <option value="other">Other</option>
                    </select>
                </div>
                <div>
                    <label class="block text-sm font-medium mb-2">Alcohol %</label>
                    <input type="number" id="alcoholPercentage" step="0.1" class="w-full px-3 py-2 rounded bg-white/20 border border-white/30 text-white placeholder-gray-300" placeholder="5.0">
                </div>
                <div>
                    <label class="block text-sm font-medium mb-2">Volume (oz)</label>
                    <input type="number" id="volumeOz" step="0.1" class="w-full px-3 py-2 rounded bg-white/20 border border-white/30 text-white placeholder-gray-300" placeholder="12">
                </div>
                <div>
                    <label class="block text-sm font-medium mb-2">Price ($)</label>
                    <input type="number" id="price" step="0.01" class="w-full px-3 py-2 rounded bg-white/20 border border-white/30 text-white placeholder-gray-300" placeholder="8.00">
                </div>
                <div class="md:col-span-2 lg:col-span-3 flex gap-2">
                    <button type="submit" class="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 px-6 py-2 rounded-lg font-medium transition-all duration-200">
                        Add Drink
                    </button>
                    <button type="button" id="addAnotherBtn" class="bg-green-600 hover:bg-green-700 px-6 py-2 rounded-lg font-medium transition-all duration-200" disabled>
                        + Add Another
                    </button>
                </div>
            </form>
        `;
        
        userWindowsSection.appendChild(drinkFormSection);
        
        // Set up event listeners for the form
        this.setupDrinkFormListeners();
    }

    setupDrinkFormListeners() {
        // Drink form submission
        document.getElementById('drinkForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addDrink();
        });

        // Monitor form changes to enable/disable "Add Another" button
        document.getElementById('drinkForm').addEventListener('input', () => {
            const hasFormData = document.getElementById('drinkName').value && 
                               document.getElementById('alcoholPercentage').value && 
                               document.getElementById('volumeOz').value && 
                               document.getElementById('price').value;
            
            if (hasFormData && this.lastDrinkData) {
                document.getElementById('addAnotherBtn').disabled = false;
            } else {
                document.getElementById('addAnotherBtn').disabled = true;
            }
        });

        // Quick add another drink
        document.getElementById('addAnotherBtn').addEventListener('click', () => this.addAnotherDrink());

        // Auto-fill drink form when type changes
        document.getElementById('drinkType').addEventListener('change', (e) => {
            const type = e.target.value;
            const presetDrinks = {
                'beer': { alcohol: 5.0, volume: 12, price: 8.00 },
                'wine': { alcohol: 12.0, volume: 6, price: 12.00 },
                'spirit': { alcohol: 40.0, volume: 1.5, price: 10.00 },
                'cocktail': { alcohol: 15.0, volume: 7, price: 15.00 }
            };
            
            const preset = presetDrinks[type];
            if (preset) {
                document.getElementById('alcoholPercentage').value = preset.alcohol;
                document.getElementById('volumeOz').value = preset.volume;
                document.getElementById('price').value = preset.price;
            }
        });
    }

    startAllUserTimers() {
        this.users.forEach(user => {
            const userDrinks = this.allDrinks.filter(drink => drink.user_id === user.id);
            if (userDrinks.length > 0) {
                this.startUserTimer(user.id);
            }
        });
    }

    updateCombinedStats() {
        if (this.allDrinks.length < 2) {
            document.getElementById('avgTimeBetween').textContent = '--';
            document.getElementById('drinksPerHour').textContent = '--';
            document.getElementById('sessionDuration').textContent = '--';
            return;
        }

        // Calculate average time between all drinks (across all users)
        let totalInterval = 0;
        for (let i = 0; i < this.allDrinks.length - 1; i++) {
            const currentDrinkTime = new Date(this.allDrinks[i].order_time);
            const previousDrinkTime = new Date(this.allDrinks[i + 1].order_time);
            totalInterval += currentDrinkTime - previousDrinkTime;
        }
        const avgIntervalMs = totalInterval / (this.allDrinks.length - 1);
        const avgHours = Math.floor(avgIntervalMs / 3600000);
        const avgMinutes = Math.floor((avgIntervalMs % 3600000) / 60000);
        const avgSeconds = Math.floor((avgIntervalMs % 60000) / 1000);
        
        let avgTimeText = '';
        if (avgHours > 0) {
            avgTimeText = `${avgHours}h ${avgMinutes}m`;
        } else if (avgMinutes > 0) {
            avgTimeText = `${avgMinutes}m ${avgSeconds}s`;
        } else {
            avgTimeText = `${avgSeconds}s`;
        }
        document.getElementById('avgTimeBetween').textContent = avgTimeText;

        // Calculate drinks per hour across all users
        if (this.allDrinks.length > 0) {
            const firstDrinkTime = new Date(this.allDrinks[this.allDrinks.length - 1].order_time);
            const sessionDurationMs = Date.now() - firstDrinkTime.getTime();
            const sessionDurationHours = sessionDurationMs / 3600000;
            const drinksPerHour = this.allDrinks.length / sessionDurationHours;
            document.getElementById('drinksPerHour').textContent = drinksPerHour.toFixed(1);
        }

        // Calculate session duration across all users
        if (this.allDrinks.length > 0) {
            const firstDrinkTime = new Date(this.allDrinks[this.allDrinks.length - 1].order_time);
            const sessionDurationMs = Date.now() - firstDrinkTime.getTime();
            const sessionHours = Math.floor(sessionDurationMs / 3600000);
            const sessionMinutes = Math.floor((sessionDurationMs % 3600000) / 60000);
            const sessionSeconds = Math.floor((sessionDurationMs % 60000) / 1000);
            
            let sessionText = '';
            if (sessionHours > 0) {
                sessionText = `${sessionHours}h ${sessionMinutes}m`;
            } else if (sessionMinutes > 0) {
                sessionText = `${sessionMinutes}m ${sessionSeconds}s`;
            } else {
                sessionText = `${sessionSeconds}s`;
            }
            document.getElementById('sessionDuration').textContent = sessionText;
        }
    }

    async addDrink() { // MAIN_ADD_DRINK_METHOD
        const drinkData = {
            name: document.getElementById('drinkName').value,
            type: document.getElementById('drinkType').value,
            alcohol_percentage: parseFloat(document.getElementById('alcoholPercentage').value),
            volume_ml: parseFloat(document.getElementById('volumeOz').value) * 29.5735, // Convert oz to ml
            price: parseFloat(document.getElementById('price').value),
            user_id: this.currentUserId
        };

        // Validate required fields
        if (!drinkData.name || !drinkData.alcohol_percentage || !drinkData.volume_ml || !drinkData.price) {
            this.showMessage('Please fill in all required fields', 'error');
            return;
        }

        try {
            const response = await fetch('/api/drinks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(drinkData)
            });

            if (response.ok) {
                const newDrink = await response.json();
                drinkData.id = newDrink.id;
                drinkData.order_time = new Date().toISOString();
                
                this.drinks.unshift(drinkData);
                this.allDrinks.unshift(drinkData);
                this.displayDrinks();
                this.updateTabTotal();
                
                // Update the specific user's timer and BAC (MAIN_ADD_DRINK)
                this.updateUserTimerDisplay(this.currentUserId);
                this.updateUserBAC(this.currentUserId);
                this.updateUserDrinkingPace(this.currentUserId);
                
                // Update combined stats
                this.updateCombinedStats();

                // Store last drink data for quick add (MAIN_ADD_DRINK)
                this.lastDrinkData = {
                    name: drinkData.name,
                    type: drinkData.type,
                    alcohol_percentage: drinkData.alcohol_percentage,
                    volume_ml: drinkData.volume_ml,
                    price: drinkData.price
                };
                
                // Enable "Add Another" button
                document.getElementById('addAnotherBtn').disabled = false;

                // Clear form and hide it
                document.getElementById('drinkForm').reset();
                document.getElementById('drinkFormSection').style.display = 'none';
                this.showMessage('Drink added successfully!', 'success');
            } else {
                this.showMessage('Error adding drink', 'error');
            }
        } catch (error) {
            console.error('Error adding drink:', error);
            this.showMessage('Error adding drink', 'error');
        }
    }

    async addAnotherDrink() {
        if (!this.lastDrinkData || !this.currentUserId) return;
        
        const drinkData = {
            ...this.lastDrinkData,
            user_id: this.currentUserId
        };

        try {
            const response = await fetch('/api/drinks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(drinkData)
            });

            if (response.ok) {
                const newDrink = await response.json();
                drinkData.id = newDrink.id;
                drinkData.order_time = new Date().toISOString();
                
                this.drinks.unshift(drinkData);
                this.allDrinks.unshift(drinkData);
                this.displayDrinks();
                this.updateTabTotal();
                
                // Update the specific user's timer and BAC
                this.updateUserTimerDisplay(this.currentUserId);
                this.updateUserBAC(this.currentUserId);
                this.updateUserDrinkingPace(this.currentUserId);
                
                // Update combined stats
                this.updateCombinedStats();
                
                // Hide the form
                document.getElementById('drinkFormSection').style.display = 'none';
                
                this.showMessage('Another drink added!', 'success');
            } else {
                this.showMessage('Error adding drink', 'error');
            }
        } catch (error) {
            console.error('Error adding drink:', error);
            this.showMessage('Error adding drink', 'error');
        }
    }

    displayDrinks() {
        const drinksList = document.getElementById('drinksList');
        drinksList.innerHTML = '';

        if (this.allDrinks.length === 0) {
            drinksList.innerHTML = '<p class="text-gray-400 text-center py-4">No drinks yet. Add your first drink above!</p>';
            return;
        }

        this.allDrinks.forEach((drink, index) => {
            const drinkCard = document.createElement('div');
            drinkCard.className = 'drink-card bg-white/5 rounded-lg p-4';
            
            const orderTime = new Date(drink.order_time).toLocaleTimeString();
            const alcoholVolume = (drink.alcohol_percentage / 100) * drink.volume_ml;
            const user = this.users.find(u => u.id === drink.user_id);
            const userName = user ? user.name : 'Unknown User';
            
            // Calculate time since previous drink (if not the first drink)
            let timeInterval = '';
            if (index < this.allDrinks.length - 1) {
                const currentDrinkTime = new Date(drink.order_time);
                const previousDrinkTime = new Date(this.allDrinks[index + 1].order_time);
                const intervalMs = currentDrinkTime - previousDrinkTime;
                const intervalHours = Math.floor(intervalMs / 3600000);
                const intervalMinutes = Math.floor((intervalMs % 3600000) / 60000);
                const intervalSeconds = Math.floor((intervalMs % 60000) / 1000);
                
                if (intervalHours > 0) {
                    timeInterval = `${intervalHours}h ${intervalMinutes}m ${intervalSeconds}s since previous`;
                } else if (intervalMinutes > 0) {
                    timeInterval = `${intervalMinutes}m ${intervalSeconds}s since previous`;
                } else {
                    timeInterval = `${intervalSeconds}s since previous`;
                }
            } else {
                timeInterval = 'First drink of the session';
            }
            
            drinkCard.innerHTML = `
                <div class="flex justify-between items-start">
                    <div>
                        <h3 class="font-semibold text-lg">${drink.name}</h3>
                        <p class="text-gray-300 text-sm">${drink.type} • ${drink.alcohol_percentage}% • ${(drink.volume_ml / 29.5735).toFixed(1)}oz</p>
                        <p class="text-gray-400 text-xs">Ordered by ${userName} at ${orderTime}</p>
                        <p class="text-blue-300 text-xs">${timeInterval}</p>
                    </div>
                    <div class="text-right">
                        <div class="text-xl font-bold text-green-400">$${drink.price.toFixed(2)}</div>
                        <div class="text-sm text-gray-300">${(alcoholVolume / 29.5735).toFixed(1)}oz alcohol</div>
                    </div>
                </div>
            `;
            
            drinksList.appendChild(drinkCard);
        });
    }

    async updateTabTotal() {
        try {
            // Calculate combined total from all users
            const total = this.allDrinks.reduce((sum, drink) => sum + drink.price, 0);
            document.getElementById('totalTab').textContent = `$${total.toFixed(2)}`;
        } catch (error) {
            console.error('Error updating tab total:', error);
        }
    }





    calculateBAC(alcoholGrams, weightLbs, heightInches, sex, hours) {
        // Convert weight to kg
        const weightKg = weightLbs * 0.453592;
        
        // Calculate body water using Watson formula
        let bodyWater;
        if (sex === 'male') {
            bodyWater = -2.097 + (0.1069 * heightInches) + (0.2466 * weightLbs);
        } else {
            bodyWater = -2.097 + (0.1069 * heightInches) + (0.2466 * weightLbs);
        }
        
        // Convert body water to liters
        const bodyWaterLiters = bodyWater * 0.1;
        
        // Widmark factor (r) - average for males and females
        const widmarkFactor = sex === 'male' ? 0.68 : 0.55;
        
        // Calculate BAC
        const bac = (alcoholGrams / (bodyWaterLiters * 1000 * widmarkFactor)) - (0.015 * hours);
        
        return Math.max(0, bac);
    }

    async startSession() {
        if (!this.currentUserId) return;
        
        try {
            await fetch('/api/sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_id: this.currentUserId })
            });
            this.sessionStartTime = new Date();
        } catch (error) {
            console.error('Error starting session:', error);
        }
    }

    showMessage(message, type) {
        // Remove existing messages
        const existingMessages = document.querySelectorAll('.message');
        existingMessages.forEach(msg => msg.remove());

        // Create new message
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}`;
        messageDiv.textContent = message;

        // Insert at top of container
        const container = document.querySelector('.container');
        container.insertBefore(messageDiv, container.firstChild);

        // Auto-remove after 3 seconds
        setTimeout(() => {
            if (messageDiv.parentNode) {
                messageDiv.remove();
            }
        }, 3000);
    }



    // Auto-update all user BACs, drinking pace, and combined stats every minute
    startBACUpdates() {
        setInterval(() => {
            this.users.forEach(user => {
                this.updateUserBAC(user.id);
                this.updateUserDrinkingPace(user.id);
            });
            this.updateCombinedStats();
        }, 60000); // Update every minute
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new BarTabTracker();
    app.startBACUpdates();
    
    // Add some preset drink options for convenience (volumes in ounces)
    const presetDrinks = {
        'beer': { alcohol: 5.0, volume: 12, price: 8.00 },
        'wine': { alcohol: 12.0, volume: 6, price: 12.00 },
        'spirit': { alcohol: 40.0, volume: 1.5, price: 10.00 },
        'cocktail': { alcohol: 15.0, volume: 7, price: 15.00 }
    };

    // Auto-fill drink form when type changes
    document.getElementById('drinkType').addEventListener('change', (e) => {
        const type = e.target.value;
        const preset = presetDrinks[type];
        if (preset) {
            document.getElementById('alcoholPercentage').value = preset.alcohol;
            document.getElementById('volumeOz').value = preset.volume;
            document.getElementById('price').value = preset.price;
        }
    });
});
