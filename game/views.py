from django.shortcuts import render,redirect,get_object_or_404
from django.contrib import messages
from django.contrib.auth.models import User
from django.contrib.auth import login, authenticate, logout
from django.contrib.auth.forms import AuthenticationForm
import json
from django.http import JsonResponse
from django.db.models import Max
from .models import GameScore,GameRoom, RoomScore

# Create your views here.
def index(request):
    high_score = 0
    if request.user.is_authenticated:
        max_score_obj = GameScore.objects.filter(user=request.user).aggregate(Max('score'))
        high_score = max_score_obj['score__max'] or 0 
        
    # --- NEW: GLOBAL TOP 5 LEADERBOARD LOGIC ---
    # 1. Group by username
    # 2. Find the Max score for that user
    # 3. Order by the max score (descending)
    # 4. Grab the top 5 ([:5])
    top_scores = GameScore.objects.values('user__username').annotate(max_score=Max('score')).order_by('-max_score')[:5]

    # Pass both variables to the HTML!
    context = {
        'high_score': high_score,
        'top_scores': top_scores
    }
    
    return render(request, 'game/index.html', context)

def signin(request):
    if request.method == 'POST':
        form = AuthenticationForm(request, data=request.POST)
        if form.is_valid():
            username = form.cleaned_data.get('username')
            password = form.cleaned_data.get('password')
            user = authenticate(username=username, password=password)
            if user is not None:
                login(request, user) # This officially logs them in!
                return redirect('index') # Send them to the homepage
            else:
                messages.error(request, "Invalid username or password.")
        else:
            messages.error(request, "Invalid username or password.")
    else:
        form = AuthenticationForm()
    
    return render(request, 'game/signin.html', {'form': form})

def logout_view(request):
    logout(request)
    return redirect('index')

def signup(request):
    if request.method == 'POST':
        username = request.POST.get('username')
        password = request.POST.get('password')
        confirm_password = request.POST.get('confirm_password')
        
        # --- NEW: Grab the Name and Email from the form ---
        first_name = request.POST.get('first_name')
        email = request.POST.get('email')

        if password == confirm_password:
            if User.objects.filter(username=username).exists():
                messages.error(request, 'Username already taken!')
                return redirect('signup')
            else:
                # --- NEW: Save the first_name and email into the database! ---
                user = User.objects.create_user(
                    username=username, 
                    password=password,
                    first_name=first_name, 
                    email=email
                )
                user.save()
                messages.success(request, 'Account created successfully! Please log in.')
                return redirect('signin')
        else:
            messages.error(request, 'Passwords do not match!')
            return redirect('signup')

    return render(request, 'game/signup.html')

def play_game(request): 
    high_score = 0
    if request.user.is_authenticated:
        # Find their specific high score in the database
        max_score_obj = GameScore.objects.filter(user=request.user).aggregate(Max('score'))
        high_score = max_score_obj['score__max'] or 0
        
    # Pass 'high_score' to the template so the HTML can use it!
    return render(request, 'game/game_page.html', {'high_score': high_score})

def save_score(request):
    if request.method == "POST" and request.user.is_authenticated:
        try:
            # Read the hidden JSON data sent by the Javascript
            data = json.loads(request.body)
            score_val = data.get('score', 0)
            
            # Save it to the database!
            GameScore.objects.create(user=request.user, score=score_val)
            return JsonResponse({"status": "success"})
        except Exception as e:
            return JsonResponse({"status": "error", "message": str(e)})
            
    return JsonResponse({"status": "invalid"})

def fpass(request):
    if request.method == 'POST':
        # 1. Get the data from the HTML form
        username = request.POST.get('username')
        new_pass = request.POST.get('password')
        confirm_pass = request.POST.get('confirm_password')

        # 2. Check if passwords match
        if new_pass != confirm_pass:
            messages.error(request, "Passwords do not match!")
            return redirect('fpass')

        # 3. Find the user and update the database
        try:
            user = User.objects.get(username=username)
            user.set_password(new_pass) # This securely hashes the password!
            user.save() # This saves the new password to the database!
            
            messages.success(request, "Password updated successfully! Please log in.")
            return redirect('signin') # Make sure 'signin' matches your login url name
            
        except User.DoesNotExist:
            messages.error(request, "Username not found.")
            return redirect('fpass')

    # If it's just a normal page load (GET request), show the form
    return render(request, 'game/fpass.html')

# --- NEW MULTIPLAYER VIEWS ---
def setup_room(request):
    if request.method == 'POST':
        player_names = request.POST.getlist('players[]')
        
        room = GameRoom.objects.create(
            host=request.user if request.user.is_authenticated else None,
            total_players=len(player_names)
        )
        
        # 🔥 THE NEW NAMING LOGIC
        # 'enumerate(..., start=1)' keeps track of which player number we are on!
        for index, name in enumerate(player_names, start=1):
            safe_name = name.strip()
            
            # If they left it blank, automatically name them "Player X"
            if not safe_name:
                safe_name = f"Player {index}"
                
            RoomScore.objects.create(room=room, player_name=safe_name)
            
        return redirect('play_room', room_id=room.id)

    return render(request, 'game/setup_room.html')

def play_room(request, room_id):
    room = get_object_or_404(GameRoom, id=room_id)
    # Get all players in this room, ordered by their ID so they play in the order they were typed
    scores = room.scores.all().order_by('id')
    
    # Find the first player who hasn't finished their turn yet
    current_player = scores.filter(is_finished=False).first()
    
    # If no current player is found, the game is over! Find the winner.
    if not current_player and not room.is_completed:
        room.is_completed = True
        # Sort by score descending to find the highest
        winner = scores.order_by('-score').first()
        if winner:
            room.winner_name = winner.player_name
        room.save()

    # Handle the score submission when a player's turn ends
    if request.method == 'POST':
        raw_score = request.POST.get('score', '0')
        
        # 🔥 THE BULLETPROOF FIX: Strip out everything except numbers
        clean_score = ''.join(filter(str.isdigit, str(raw_score)))
        
        # If it's completely empty for some reason, default to 0
        if clean_score == '':
            clean_score = '0'

        if current_player:
            current_player.score = int(clean_score)
            current_player.is_finished = True
            current_player.save()
            
        # Reload the page so the next player's turn starts!
        return redirect('play_room', room_id=room.id)

    return render(request, 'game/play_room.html', {
        'room': room,
        'scores': scores,
        'current_player': current_player,
    })

def abandon_room(request, room_id):
    # Deletes the room and kicks everyone back to the home page
    GameRoom.objects.filter(id=room_id).delete()
    return redirect('index')